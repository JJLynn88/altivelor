import { defineConfig, type Plugin, type ViteDevServer } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { existsSync, statSync } from "node:fs";
import { readFile, rm } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import { URL } from "node:url";






import { formatOverridesPlugin } from "./export-plugins/format-overrides-plugin.ts";
import { contentPlugin } from "./export-plugins/content-plugin/index.ts";import { mediaAssetsPlugin } from "./export-plugins/media-assets-plugin.ts";

/** Academic demonstration photos are copied from public/ only when demonstration mode is enabled for the build. */
function omitDemoMediaPlugin(): Plugin {
  let demoEnabled = false;
  return {
    name: "omit-demo-media",
    apply: "build",
    configResolved(config) {
      demoEnabled = config.env["VITE_ACADEMIC_DEMO"] === "true";
    },
    async closeBundle() {
      if (demoEnabled || this.environment?.config?.build?.ssr) return;
      await rm(path.resolve(__dirname, "dist/client/demo-media"), { recursive: true, force: true });
    }
  };
}

function aircraftMediaManifestPlugin(): Plugin {
  const moduleId = "virtual:aircraft-media";
  const resolvedModuleId = "\0" + moduleId;
  const manifestPath = path.resolve(__dirname, "airo-media.json");
  return {
    name: "aircraft-media-manifest",
    resolveId(id: string) {
      return id === moduleId ? resolvedModuleId : null;
    },
    async load(id: string) {
      if (id !== resolvedModuleId) return null;
      this.addWatchFile(manifestPath);
      const manifest = await readFile(manifestPath, "utf8");
      return `export default ${manifest};`;
    },
    handleHotUpdate({ file, server }) {
      if (file !== manifestPath) return;
      const module = server.moduleGraph.getModuleById(resolvedModuleId);
      if (module) server.moduleGraph.invalidateModule(module);
      server.ws.send({ type: "full-reload" });
      return [];
    }
  };
}

function extractHostname(value: string): string {
  try {
    if (value.includes("://")) {
      return new URL(value).hostname;
    }
    return value;
  } catch {
    return value;
  }
}

function apiDevPlugin(): Plugin {
  return {
    name: "api-dev",
    apply: "serve",
    configureServer(server: ViteDevServer) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith("/api")) return next();
        try {
          const mod = await server.ssrLoadModule("/src/server/entry.ts");
          const handler = mod.default;
          handler(req, res, next);
        } catch (err) {
          if (err instanceof Error) server.ssrFixStacktrace(err);
          next(err);
        }
      });
    }
  };
}

/**
 * Serves a configured automation worktree. The root is trusted process
 * configuration; request headers never select a directory or module.
 */
const MIME_TYPES: Record<string, string> = {
  ".js": "application/javascript",
  ".mjs": "application/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".json": "application/json"
};

function worktreePreviewPlugin(): Plugin {
  const serverBundleCache = new Map<string, {app: unknown;mtimeMs: number;}>();

  return {
    name: "worktree-preview",
    apply: "serve",
    configureServer(server: ViteDevServer) {
      server.middlewares.use(async (req, res, next) => {
        const configuredRoot = process.env.WORKTREE_PREVIEW_ROOT;
        if (!configuredRoot) return next();
        const worktreeRoot = path.resolve(configuredRoot);

        const clientDir = path.join(worktreeRoot, "dist", "client");
        const indexPath = path.join(clientDir, "index.html");

        if (!existsSync(indexPath)) {
          res.setHeader("X-Worktree-Status", "not-built");
          res.statusCode = 503;
          res.end(JSON.stringify({ error: "Worktree build not found. Run vite build first." }));
          return;
        }

        const url = req.url || "/";

        const ext = path.extname(url.split("?")[0] || "");
        if (ext && ext !== ".html") {
          const assetPath = path.resolve(clientDir, "." + (url.split("?")[0] || ""));
          if (assetPath.startsWith(clientDir + path.sep) && existsSync(assetPath)) {
            res.setHeader("Content-Type", MIME_TYPES[ext] || "application/octet-stream");
            res.end(await readFile(assetPath));
            return;
          }
        }

        const bundlePath = path.join(worktreeRoot, "dist", "server.bundle.mjs");
        if (!existsSync(bundlePath)) {
          res.setHeader("Content-Type", "text/html");
          res.end(await readFile(indexPath, "utf-8"));
          return;
        }

        try {
          const bundleMtime: number = statSync(bundlePath).mtimeMs;
          let cached = serverBundleCache.get(worktreeRoot);
          if (!cached || cached.mtimeMs < bundleMtime) {
            const cacheBuster: string = `?t=${bundleMtime}`;
            // The import target is under the operator-configured root, never request-selected.
            // eslint-disable-next-line no-unsanitized/method -- trusted WORKTREE_PREVIEW_ROOT and fixed bundle path
            const mod = await import(/* @vite-ignore */`${bundlePath}${cacheBuster}`);
            cached = { app: mod.default, mtimeMs: bundleMtime };
            serverBundleCache.set(worktreeRoot, cached);
          }

          const app = cached.app as (
          req: IncomingMessage,
          res: ServerResponse,
          next: () => void)
          => void;

          app(req, res, () => {
            readFile(indexPath, "utf-8").then((html) => {
              res.setHeader("Content-Type", "text/html");
              res.end(html);
            }).catch(() => {
              res.statusCode = 500;
              res.end("Failed to read index.html");
            });
          });
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          res.statusCode = 500;
          res.end(JSON.stringify({ error: `Worktree server bundle failed: ${message}` }));
        }
      });
    }
  };
}

/**
 * SSR dev middleware accessible via path prefix. Enables automation tools to
 * fetch server-rendered HTML without relying on headers that proxies may strip.
 *
 * /__ssr/preview/*         — live SSR from current source (ssrLoadModule)
 * /__ssr/worktree/{id}/*   — SSR from a pre-built automation worktree
 */
function ssrDevPlugin(): Plugin {
  const worktreeBundleCache = new Map<string, {app: unknown;mtimeMs: number;}>();

  async function renderFromSource(
  server: ViteDevServer,
  routePath: string,
  req: IncomingMessage,
  res: ServerResponse)
  : Promise<void> {
    try {
      const mod = await server.ssrLoadModule("/src/entry-server.tsx");
      const renderFn = mod.render as (url: string) => Promise<{
        html: string;
        head: string;
        status: number;
        redirect?: string;
      }>;
      const result = await renderFn(routePath);

      if (result.redirect) {
        res.statusCode = result.status;
        res.setHeader("Location", result.redirect);
        res.end();
        return;
      }

      const template: string = await readFile(
        path.resolve(__dirname, "index.html"),
        "utf-8"
      );
      const html: string = template.
      replace("<!--app-head-->", result.head).
      replace("<!--app-html-->", result.html);

      res.statusCode = result.status;
      res.setHeader("Content-Type", "text/html");
      res.end(html);
    } catch (err) {
      if (err instanceof Error) server.ssrFixStacktrace(err);
      const message = err instanceof Error ? err.message : String(err);
      res.statusCode = 500;
      res.end(JSON.stringify({ error: `SSR render failed: ${message}` }));
    }
  }

  async function renderFromWorktreeBuild(
  configuredRoot: string,
  routePath: string,
  req: IncomingMessage,
  res: ServerResponse)
  : Promise<void> {
    const worktreeRoot = path.resolve(configuredRoot);
    const clientDir: string = path.join(worktreeRoot, "dist", "client");
    const indexPath: string = path.join(clientDir, "index.html");

    if (!existsSync(indexPath)) {
      res.setHeader("X-Worktree-Status", "not-built");
      res.statusCode = 503;
      res.end(JSON.stringify({ error: "Worktree build not found. Run vite build first." }));
      return;
    }

    const ext: string = path.extname(routePath.split("?")[0] || "");
    if (ext && ext !== ".html") {
      const assetPath: string = path.resolve(clientDir, "." + routePath.split("?")[0]);
      if (assetPath.startsWith(clientDir + path.sep) && existsSync(assetPath)) {
        res.setHeader("Content-Type", MIME_TYPES[ext] || "application/octet-stream");
        res.end(await readFile(assetPath));
        return;
      }
    }

    const bundlePath: string = path.join(worktreeRoot, "dist", "server.bundle.mjs");
    if (!existsSync(bundlePath)) {
      res.setHeader("Content-Type", "text/html");
      res.end(await readFile(indexPath, "utf-8"));
      return;
    }

    try {
      const bundleMtime: number = statSync(bundlePath).mtimeMs;
      let cached = worktreeBundleCache.get(worktreeRoot);
      if (!cached || cached.mtimeMs < bundleMtime) {
        const cacheBuster: string = `?t=${bundleMtime}`;
        // The import target is under the operator-configured root, never request-selected.
        // eslint-disable-next-line no-unsanitized/method -- trusted WORKTREE_PREVIEW_ROOT and fixed bundle path
        const mod = await import(/* @vite-ignore */`${bundlePath}${cacheBuster}`);
        cached = { app: mod.default, mtimeMs: bundleMtime };
        worktreeBundleCache.set(worktreeRoot, cached);
      }

      const app = cached.app as (
      req: IncomingMessage,
      res: ServerResponse,
      next: () => void)
      => void;

      // Rewrite req.url to the actual route path so the Express app routes correctly
      const originalUrl: string | undefined = req.url;
      req.url = routePath;
      app(req, res, () => {
        req.url = originalUrl;
        readFile(indexPath, "utf-8").then((html) => {
          res.setHeader("Content-Type", "text/html");
          res.end(html);
        }).catch(() => {
          res.statusCode = 500;
          res.end("Failed to read index.html");
        });
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      res.statusCode = 500;
      res.end(JSON.stringify({ error: `Worktree server bundle failed: ${message}` }));
    }
  }

  return {
    name: "ssr-dev",
    apply: "serve",
    configureServer(server: ViteDevServer) {
      server.middlewares.use(async (req, res, next) => {
        const url: string = req.url || "";
        if (!url.startsWith("/__ssr/")) return next();

        const stripped: string = url.slice("/__ssr/".length);

        if (stripped.startsWith("preview") && (stripped.length === 7 || stripped[7] === "/")) {
          const routePath: string = stripped.length <= 8 ? "/" : "/" + stripped.slice(8).split("?")[0];
          await renderFromSource(server, routePath, req, res);
        } else if (stripped.startsWith("worktree/")) {
          const configuredRoot = process.env.WORKTREE_PREVIEW_ROOT;
          if (!configuredRoot) {
            res.statusCode = 404;
            res.end(JSON.stringify({ error: "Worktree preview is not configured" }));
            return;
          }
          const rest: string = stripped.slice("worktree/".length);
          const slashIdx: number = rest.indexOf("/");
          const routePath: string = slashIdx === -1 ? "/" : "/" + rest.slice(slashIdx + 1).split("?")[0];
          await renderFromWorktreeBuild(configuredRoot, routePath, req, res);
        } else {
          res.statusCode = 404;
          res.end(JSON.stringify({ error: "Unknown /__ssr/ variant" }));
        }
      });
    }
  };
}

const allowedHosts: string[] = [];
const corsOrigins: string[] = [];

if (process.env.FRONTEND_DOMAIN) {
  const frontendHost = extractHostname(process.env.FRONTEND_DOMAIN);
  allowedHosts.push(frontendHost);
  corsOrigins.push(`http://${frontendHost}`, `https://${frontendHost}`);
}
if (process.env.ALLOWED_ORIGINS) {
  const origins = process.env.ALLOWED_ORIGINS.split(",");
  allowedHosts.push(...origins.map(extractHostname));
  corsOrigins.push(...origins);
}
if (process.env.VITE_PARENT_ORIGIN) {
  allowedHosts.push(extractHostname(process.env.VITE_PARENT_ORIGIN));
  corsOrigins.push(process.env.VITE_PARENT_ORIGIN);
}
if (allowedHosts.length === 0) {
  allowedHosts.push("*");
}
if (corsOrigins.length === 0) {
  corsOrigins.push("*");
}

export default defineConfig(({ isSsrBuild }) => ({
  envPrefix: ["VITE_", "SITE_"],

  plugins: [
  react({
    babel: {
      plugins: []
    }
  }),
  ssrDevPlugin(),
  worktreePreviewPlugin(),
  apiDevPlugin(), mediaAssetsPlugin(), aircraftMediaManifestPlugin(), omitDemoMediaPlugin(),
  formatOverridesPlugin(__dirname),
  contentPlugin()],












  resolve: {
    dedupe: ["react", "react-dom", "react-router"],
    alias: {
      nothing: "/src/fallbacks/missingModule.ts",
      "@/api": path.resolve(__dirname, "./src/server/api"),
      "@": path.resolve(__dirname, "./src")
    }
  },

  optimizeDeps: {
    include: ["react", "react-dom", "react-router", "motion/react"], exclude: ["drizzle-orm", "mysql2"]
  },

  ssr: {
    noExternal: isSsrBuild ? true : undefined
  },

  server: {
    host: process.env.HOST || "0.0.0.0",
    port: parseInt(process.env.PORT || "5173"),
    strictPort: !!process.env.PORT,
    allowedHosts: true,
    cors: {
      origin: corsOrigins,
      credentials: true,
      methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "Accept", "User-Agent"]
    },
    hmr: {
      overlay: false
    },
    watch: {
      ignored: ["**/dist/**"]
    },
    // Pre-transform the entry chain on dev-server start so the FIRST iframe
    // request doesn't pay the full cold on-demand transpile cost. Paired with
    // the container's pre-start `vite optimize` (container-scripts/preview/
    // nomad_setup.sh), this shrinks the mount→IFRAME_READY window that the
    // builder's recovery logic waits on.
    warmup: {
      clientFiles: ["./src/main.tsx", "./src/App.tsx"]
    }
  },

  preview: {
    host: process.env.HOST || "0.0.0.0",
    port: parseInt(process.env.PORT || "5173"),
    strictPort: !!process.env.PORT,
    allowedHosts,
    cors: {
      origin: corsOrigins,
      credentials: true,
      methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "Accept", "User-Agent"]
    }
  },

  build: isSsrBuild ?
  {
    outDir: "dist",
    emptyOutDir: false,
    copyPublicDir: false,
    ssr: "src/server/entry.ts",
    rollupOptions: {
      output: {
        format: "es",
        entryFileNames: "server.bundle.mjs",
        chunkFileNames: "bin/[name]-[hash].js",
        banner: "import { createRequire } from 'module';\nconst require = createRequire(import.meta.url);"
      }
    }
  } :
  {
    outDir: "dist/client",
    emptyOutDir: true,
    copyPublicDir: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/react/') || id.includes('/node_modules/react-dom/') || id.includes('/node_modules/scheduler/')) return 'react-vendor';
          if (id.includes('/node_modules/@radix-ui/')) return 'radix-ui';
          if (id.includes('/node_modules/@tanstack/react-query/')) return 'query';
          if (id.includes('/node_modules/d3-') || id.includes('/node_modules/topojson') || id.includes('/node_modules/geo')) return 'd3-map';
          if (id.includes('/node_modules/motion/') || id.includes('/node_modules/framer-motion/')) return 'motion';
          if (id.includes('/node_modules/@lexical/')) return 'lexical';
          if (id.includes('/node_modules/lucide-react/')) return 'icons';
          if (id.includes('/node_modules/html-to-image/') || id.includes('/node_modules/html2canvas')) return 'html-export';
          return undefined;
        }
      }
    }
  }
}));
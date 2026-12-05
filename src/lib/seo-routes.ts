/**
 * Auto-synced registry of publicly-crawlable routes. Consumed by the
 * /sitemap.xml handler in src/server/entry.ts.
 *
 * DO NOT add or remove paths by hand. Static paths are mirrored here from
 * src/routes.tsx automatically whenever that file is edited (any manual
 * path edit would be overwritten on the next routes.tsx change). For sync
 * to pick up a route, its `path` must be a literal string starting with "/";
 * template literals and identifier refs are skipped, and dynamic-param routes
 * like "/products/:id" are excluded. The legal pages "/privacy" and "/terms"
 * are never listed here.
 *
 * The only fields safe to hand-edit are the per-entry metadata below, after a
 * sync:
 * - `priority` (0.0–1.0): Home = 1.0, main sections = 0.8, deep pages = 0.5.
 * - `changefreq` and `lastmod`.
 */

export interface SeoRoute {
  path: string;
  changefreq?:
    | "always"
    | "hourly"
    | "daily"
    | "weekly"
    | "monthly"
    | "yearly"
    | "never";
  priority?: number;
  lastmod?: string;
}

export const seoRoutes: SeoRoute[] = [
  { path: "/", changefreq: "weekly", priority: 1.0 },
  { path: "/aircraft-exchange", changefreq: "monthly", priority: 0.8 },
  { path: "/aircraft-exchange/compare", changefreq: "monthly", priority: 0.5 },
  { path: "/ownership-intelligence", changefreq: "monthly", priority: 0.8 },
  { path: "/charter-network", changefreq: "monthly", priority: 0.8 },
  { path: "/exchange", changefreq: "monthly", priority: 0.8 },
  { path: "/exchange/buyer", changefreq: "monthly", priority: 0.5 },
  { path: "/exchange/seller", changefreq: "monthly", priority: 0.5 },
  { path: "/exchange/mandates", changefreq: "monthly", priority: 0.5 },
  { path: "/escrow-settlement", changefreq: "monthly", priority: 0.8 },
  { path: "/private-office", changefreq: "monthly", priority: 0.8 },
  { path: "/market-intelligence", changefreq: "monthly", priority: 0.8 },
  { path: "/mission-studio", changefreq: "monthly", priority: 0.8 },
  { path: "/virtual-showroom", changefreq: "monthly", priority: 0.8 },
  { path: "/virtual-showroom/compare", changefreq: "monthly", priority: 0.5 },
  { path: "/login", changefreq: "monthly", priority: 0.8 },
  { path: "/signup", changefreq: "monthly", priority: 0.8 },
  { path: "/client-login", changefreq: "monthly", priority: 0.8 },
  { path: "/my-altivelor", changefreq: "monthly", priority: 0.8 },
  { path: "/admin/media-management", changefreq: "monthly", priority: 0.5 },
  { path: "/sell-aircraft", changefreq: "monthly", priority: 0.8 },
];

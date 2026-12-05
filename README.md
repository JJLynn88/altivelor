# Altivelor

Altivelor is a private-aviation exchange and intelligence platform. The imported
application is built with React, TypeScript, Vite, Tailwind CSS, Express, Drizzle
ORM, and MySQL. Existing product pages, showroom aircraft data, demo listings,
and media are retained.

## Local development

Requirements: Node.js `>=22.22.0` and npm.

```sh
npm ci
npm run dev
```

Open the Vite URL (default `http://localhost:5173`). The frontend can be
previewed without connecting to production services. Database-backed API
features require a MySQL instance and a local
`$NOMAD_TASK_DIR/config.json` file; see [ARCHITECTURE.md](./ARCHITECTURE.md).
Copy `.env.example` to `.env` for local, non-secret defaults, and provide any
secrets only through the local runtime environment.

## Verification

```sh
npm test -- --run
npm run type-check
npm run lint
npm run build
```

See [QA_REPORT.md](./QA_REPORT.md) for migration, dependency, and validation
status.

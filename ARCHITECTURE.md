# Altivelor application architecture

## Overview

Altivelor is a Vite-built React/TypeScript web application with a client-side
site, server-rendered production pages, Express API routes, and a MySQL-backed
data layer. The exported Airo content and media plugins are included in this
repository as local source; they are not installed as external packages.

```text
Browser
  ├─ React 19 + React Router pages and shared layouts
  ├─ static content, showroom catalogue, and public media
  └─ /api/* ── Vite development middleware / Express production server
                  ├─ auth, inquiries, exchange, escrow, charter, and admin APIs
                  └─ Drizzle ORM ── MySQL
```

## Aviation intelligence data boundary

- `src/server/db/aviation-schema.ts` owns normalized manufacturer, family,
  model, variant, source-revision, individual-airframe, registration,
  verification, maintenance, ownership, engine/avionics, cabin, airport/FBO,
  cost, price, and transaction-room structures. It extends existing aircraft,
  listing, media, mandate, and transaction tables rather than replacing them.
  Existing `media_assets` and approval-history tables retain publication-rights
  state and media provenance.
- Model specifications requiring field-level provenance are stored in
  `av_specification_values`: each field value has its own source revision,
  revision number, verification state, and optional verifier attribution.
  `av_required_spec_fields` defines completeness expectations per variant.
- `scripts/import-aviation-specifications.ts` is the repeatable import entry
  point. It validates HTTPS citation metadata and verifies the local source-file
  SHA-256 before writing in a transaction. The batch's local file path is not
  persisted. See [AVIATION_DATA_PIPELINE.md](./AVIATION_DATA_PIPELINE.md).
- The admin completeness page/API is protected by `requireAdminKey`. It reports
  model-level technical-field states only and does not expose private
  airframe, owner, seller, listing, or transaction records.
- `src/lib/showroom-data.ts` remains the customer-facing static showcase source.
  The aviation tables do not silently replace it or fabricate listings. A
  rights-approved database media adapter still needs to be connected to the
  customer resolver.

## Application layers

### Frontend

- `src/main.tsx`, `src/App.tsx`, `src/router.ts`, and `src/routes.tsx` bootstrap
  React and define navigation.
- `src/pages/` contains the home page and product surfaces: aircraft exchange,
  virtual showroom, mission studio, ownership and market intelligence, charter,
  escrow, private office, account, and admin media management.
- `src/layouts/` and `src/layouts/parts/` provide shared site, dashboard, header,
  and footer structures.
- `src/components/` contains product components and the reusable UI primitives.
- `src/styles/globals.css`, Tailwind, and the PostCSS configuration provide the
  design system.

### Content, aircraft data, and media

- `src/content/pages/*.json` holds authored page content, with shared definitions
  in `src/content/schemas.ts`.
- `export-plugins/content-plugin/` and `export-plugins/format-overrides-plugin.ts`
  load and transform that content at build/development time.
- `src/lib/showroom-data.ts` is the static aircraft-intelligence/showroom
  catalogue (25 aircraft records in this export). Its model, provenance, and
  media-zone data are separate from transactional aircraft listings.
- `src/server/api/admin/seed/POST.ts` contains ten explicitly labelled demo
  aircraft used to seed an empty listings table. Do not treat those as live
  customer inventory.
- `public/assets/` contains the imported images, media, and uploads;
  `public/data/world-110m.json` supports map views.
- Root `airo-media.json` is the media-slot manifest used by
  `export-plugins/media-assets-plugin.ts`. The manifest resolves image slots to
  local uploads, data URIs, or allowlisted HTTPS media redirects. The public
  copy is also shipped as a static asset.

### Server and persistence

- `src/server/entry.ts` registers Express API routes, request limits, security
  middleware, SSR, and SEO endpoints. In development, `apiDevPlugin` in
  `vite.config.ts` loads that server entry for `/api/*`; the production build
  emits an SSR server bundle.
- `src/server/api/` contains endpoint handlers. Administrative migration and
  seed endpoints require `ADMIN_API_KEY`; auth uses Better Auth.
- `src/server/db/schema.ts` defines the MySQL schema. `src/server/db/client.ts`
  connects with `mysql2` and Drizzle ORM.
- `src/server/db/config.ts` reads credentials from
  `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` (or `DB_PASS`), and `DB_NAME`;
  it retains `$NOMAD_TASK_DIR/config.json` (default `/local/config.json`) as a
  fallback for existing deployments. Local development uses the MySQL service
  in `compose.yaml` and the ignored `.env` file. Database files and secrets are
  not part of this repository.
- `drizzle/` contains versioned Drizzle migrations. `npm run db:migrate` applies
  them and runs the idempotent supplemental table migrations through
  `scripts/db-migrate-supplemental.ts`. The admin migration endpoints remain
  available for protected operational use.
- `src/server/lib/emailProvider.ts` supports Resend, SendGrid, and Postmark;
  without a configured provider it reports that email was not sent.
- `export-plugins/airo-secrets.ts` is a local adapter that reads server secrets
  from `process.env`; it does not provision secrets or a database.

### Build and checks

- npm is the package manager; `package-lock.json` is the dependency lockfile.
- Vite builds the browser bundle and SSR bundle (`npm run build`).
- Vitest runs unit/component tests (`npm test -- --run`); ESLint and TypeScript
  are available as `npm run lint` and `npm run type-check`.
- Local MySQL can be started with `npm run db:up` and stopped with
  `npm run db:down`. Applying migrations requires the DB service and the local
  database settings.
- Node.js `>=22.22.0` is required.

## Portability and external services

- No GoDaddy Commerce SDK/package or GoDaddy API request is required by the
  source. GoDaddy-specific Commerce environment-variable normalization is
  dormant compatibility code; the `@godaddy` npm scope configuration was
  removed because there are no packages in that scope.
- Some image/logo slots and the cookie-consent script still use GoDaddy
  `wsimg.com` hosts. Those assets/scripts need network access and remain an
  external presentation dependency. Logo media URLs include vendor
  customer/session identifiers; these are URL metadata, not API credentials.
  Review or replace them before making the repository or manifest public.
- The server is not fully portable without a MySQL service. Local development
  can use the provided Compose service; hosted deployments need their own
  database configuration. Authentication additionally requires
  `BETTER_AUTH_SECRET`, and admin/email functions require their respective
  server-only secrets.
- Better Auth currently trusts localhost and Airo preview origins in its
  origin callback. Validate/update that allowlist for a separately hosted
  production domain before enabling sign-in there.
- `npm run preview` is Vite's production asset preview, not a configured
  standalone production process manager. The built SSR entry starts its own
  Express listener when run under production mode.

See [QA_REPORT.md](./QA_REPORT.md) for the import/security scan and validation
results.

## Directive 025 customer media interface

Customer model photography resolves through `src/lib/aircraft-media-resolver.ts`.
The current catalog adapter requires an available slot, exact aircraft model,
matching category, verified classification, confirmed usage rights, a source
URL, copyright holder, and verification date. A floor plan must also match the
configuration slot. Customer components display a pending state when no asset
passes the resolver. Exchange pages require listing-specific approval and display
a pending state until that interface exists.

Copilot owns the persistent registry, approval workflow, listing identity, and
storage. Its public read interface should supply approved assets keyed by
aircraft model or listing ID and exact media category, with source, rights, and
verification metadata. The resolver is the customer-side integration point.
The legacy Airo slot adapter remains the static-shop delivery mechanism for
records that already pass the customer resolver. A separate database-backed
public projection is available at `/api/media/catalog/:aircraftId`; it requires
exact model/category identity and approved, attributed, in-scope, unexpired
publication rights before returning an approved storage path. It does not fall
back across aircraft or categories and does not replace static showroom records.

## Flagship cabin rendering

Directive 026 uses an offline Blender orthographic render for the finished
fuselage, windows, upholstery and floor. SVG registers the aircraft plate,
independent passenger image and live measurements. All three illustrations use
the same camera, floor origin and 10 plate units per inch. The shared render
input in `src/lib/flagship-cabin-specs.json` is checked against the public catalog
by tests. The Blender source is in `scripts/cabin-render/render.py`.

An evaluated alternative was a runtime Three.js scene with physically based
materials, light maps, and rigged characters. The fixed orthographic experience
uses offline rendering to retain image quality and measurement scale with four
shared WebP requests across the three profiles and without requiring WebGL.
The approved reference informs the front-facing section and dimension brackets.
The model-specific cabin height and width come from the OEM specifications.
The fuselage contour, upholstery, seat position and portrait assets are
illustrative. Generated passengers are registered at the same scale, with
standing height used for the calibration and seated pose registration used for
visual alignment. An over-height standing figure appears beside the cabin.

## Altivelor One member preferences

The initial authenticated member slice stores only a user's home-airport
preference, distance units, and three optional communication preferences in
`member_preferences`. All communication flags default off. Changes to those
flags are appended to `member_consent_events` with a policy version and
timestamp. `GET`, `PUT`, and `DELETE /api/member/preferences` derive the user ID
from the Better Auth session; request bodies cannot select another account.
The GET response supports personal JSON export, and DELETE removes only that
account's member preference and consent history, not its authentication account.
There is no owner aircraft, maintenance, quote, reminder schedule, billing, or
saved mission data in this initial slice. A stored airport IATA code does not
map to a city-center coordinate and therefore does not alter Mission Studio
calculations.

`MEDIA_ACQUISITION.md` records candidate photos and OEM plans awaiting license
and registry approval. Cabin artwork is identified as illustration and is
independent of gallery photography.

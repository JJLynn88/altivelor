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

## Showroom visual slots and derived content

Every catalogue aircraft must render a labeled visual in each showroom slot even
while manufacturer photography rights are unconfirmed. Authorized photography
still flows only through `resolveAircraftMedia*`; when it resolves to nothing the
UI falls back to original Altivelor artwork and never to stock imagery:

- `AircraftExteriorIllustration` draws an SVG side profile and top view from
  configuration traits in `src/lib/aircraft-illustration-profiles.ts` (engine
  layout, tail, sweep, winglets) plus cabin proportions from the catalogue. It is
  schematic and not to scale; it carries no specification numbers of its own.
- `CabinLayoutSchematic` draws seats to the published cabin length and width and
  replaces "floor plan pending" panels until approved OEM artwork is licensed.
- `src/lib/aircraft-mission-profile.ts` derives mission suitability, utilization
  cost sensitivity, and acquisition options from catalogue fields and the shared
  city database using the same 10% screening margin as Range Intelligence. It
  adds no new facts; missing inputs omit the corresponding output.
- Charter profiles are size categories, so the charter hero illustrates a
  representative catalogue aircraft and says so.

`scripts/audit-visual-slots.mjs` is the browser gate: it fails when a priority
route has no imagery, a detail page lacks any required slot (hero, exterior,
cabin walkthrough, floor plan, passenger experience, mission/ownership/
acquisition sections), or placeholder text is visible.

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

## Academic demonstration mode

A private, opt-in presentation mode (`VITE_ACADEMIC_DEMO=true`, off by default and documented in `.env.example`) lets the
site be shown without manufacturer photography agreements. It does not relax the commercial safeguards: with the flag unset,
media resolution, listing storage and verification behave exactly as before.

- **Flag and notices:** `src/lib/demo-mode.ts`. Enabled builds render `DemoBanner` (always-visible notice, `noindex`) and a
  `/demo-credits` page. The flag carries no secret; never set it for a public deployment.
- **Exterior photography:** `src/lib/demo-media-manifest.json` records source page, creator, licence, retrieval date and
  modification for each openly licensed Wikimedia Commons photograph in `public/demo-media/exterior/`. Files are fetched by
  `scripts/fetch-demo-exteriors.mjs`, which rejects non-open licences. `aircraft-media-resolver.ts` returns a photo only in
  demo mode and labels it `demo-licensed`; verified-media rules are untouched. `DemoPhotoCredit` shows attribution on every
  photo. The Falcon 10X has no open photograph of the delivered aircraft and uses the labelled original illustration.
- **Fallbacks:** `AircraftExteriorMedia` shows a photo when one resolves and loads, otherwise the original exterior
  illustration. Cabin imagery remains the existing generated illustrations, labelled as such.
- **Synthetic listings:** `src/lib/demo-listings.ts` derives one clearly labelled listing per catalog aircraft (invented year,
  location and indicative price; never verified; no serial or registration). They exist only in the browser and are never
  written to MySQL, keeping demo records separate from real inventory.
- **Journeys:** `src/lib/demo-api.ts` wraps `window.fetch` in demo mode. Reads return synthetic data (listings, mandates,
  sample escrow transaction, indicative market reference data, computed value estimate). Writes are acknowledged locally and
  never forwarded; `/api/auth/*` is untouched.
- **Verification:** `scripts/audit-visual-slots.mjs` (imagery and placeholder audit) and `scripts/verify-demo-journeys.mjs`
  (journeys, asserting no write reaches the server) run against a dev server started with the flag.

In the private-review Compose stack, nginx authenticates each login and overwrites the upstream X-Review-Identity header. The application port is internal to that stack. Only the private build enables showroom submissions to the MySQL review_viewing_requests inbox. The authenticated submitter, unique request reference and database receipt time form the submission record. The designated reviewer login can retrieve the latest 100 records through GET /api/private-viewings. No commercial message is triggered.
### Commercial readiness snapshot

The administrator dashboard at `/admin/commercial-readiness` uses the existing
Better Auth session through the transaction-room HTTP authorization boundary.
It reads aggregate counts from one MySQL transaction and serves them with
`Cache-Control: no-store`. Inventory uses the existing listing approval
policy and deduplicates airframes. Broker and buyer records reflect Exchange
verification states. These database counts can include synthetic records and do
not establish market traction. Commercial metrics with no approved data source
remain unmeasured. The dashboard has no write, export, billing, or tenant role.

The private staging listing queue records reviewer actions in the append-only
`review_listing_events` table. The staging gateway supplies the authenticated
identity and the server enforces reviewer access. Queue entries display the
latest action. Evidence requests are internal notes and listing status stays
pending review.

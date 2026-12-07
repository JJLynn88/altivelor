# Altivelor QA report

## CTO Directive 027 — database and integration verification

- PR #1 contains 352 files / 70,922 additions (the earlier 44-path count
  described the local worktree baseline, not the pull request). The full file
  inventory was checked; security-sensitive DB, auth, migration, seed, public
  aircraft, and media paths were inspected directly. No API keys, private keys,
  or tracked `.env`/`config.json` files were found. The local `.env` remains
  ignored. PR #1's tracked example had fixed
  development-only DB passwords; the branch now leaves these values blank and
  Compose requires the operator to provide them. CI credentials are disposable
  test-service values, not application or production credentials.
- PR #1 admin migration, seed, and media endpoints are registered behind
  `requireAdminKey`; the public aircraft projection excludes seller contact,
  serial number, maintenance, and other private listing fields. The existing
  public media manifest contains external vendor asset URLs with identifier-like
  path segments; these were not confirmed as credentials. Replace or review
  those URLs before public source release, and do not copy their identifiers into
  new source or documentation.
- PR #1 follow-up `351e668` adds CI and removes committed local DB password
  defaults. Its two latest GitHub Actions runs passed, with a non-blocking
  Node.js 20 deprecation annotation from the v4 actions. PR #1 remains open and
  unmerged pending founder approval.
- PR #2 shares the same migration base and changes customer-side showroom,
  media resolver, cabin, and mission surfaces; its changed-file list contains
  no Drizzle schemas or migrations. Resolver tests enforce exact model identity
  and confirmed media rights. It does not yet read the database media registry;
  that adapter remains tracked in #6. The showroom branch now merges the
  database branch as parent commit `50fc4be`, with the showroom-only diff based
  on `feature/aviation-intelligence-database`; PR #2 was retargeted accordingly.
- The final aviation migration contains 40 new tables, 66 new foreign keys, no
  destructive DDL, and no MySQL identifiers longer than 64 characters. An
  initial overlength FK was caught by a fresh-database run and shortened before
  the successful final run.
- Fresh local staging schema `altivelor_staging_final`: all Drizzle and seven
  supplemental migrations applied successfully twice; 76 application tables,
  2 recorded Drizzle migrations, and 80 foreign keys are present. Aircraft,
  required-specification, and specification-value row counts are all zero.
  `/api/health` returned HTTP 200 with a live MySQL ping. The completeness
  endpoint returned HTTP 403 without `X-Admin-Key` and a zero-record report
  with a disposable staging-only key. The existing development database and
  production were not used for this migration test.
- Field-level source import validates required metadata, verifies evidence-file
  hashes before database writes, defaults values to pending, preserves source
  revisions, and makes exact reruns idempotent. No real aircraft data was
  imported. A disposable MySQL integration run inserted one synthetic source
  revision/value and required-field row; an exact second run reported zero
  inserts and one unchanged value. The new #7 integration harness applies
  migrations to a fresh disposable schema and additionally verifies changed
  source revisions preserve historical values, conflicting revision labels and
  field values roll back all writes, and invalid hashes and out-of-batch evidence
  paths fail without writes. The local MySQL run passed; its temporary schema
  and synthetic evidence files were removed. OEM source acquisition and curator
  workflow remain open work.
- Full feature-branch validation: 323 tests passed (17 files), TypeScript,
  ESLint, and client + SSR production builds passed. Build warnings remain for
  the large client chunk (~1.46 MB), upstream Zod Rollup annotations, and the
  existing deprecated Vitest `poolOptions`; no rules were weakened.
- The initial push- and PR-triggered GitHub Actions runs for PR #8 passed fresh
  MySQL migration, ESLint, tests, type-check, and client/SSR build. GitHub
  emitted a non-blocking Node.js 20 deprecation annotation for the v4 actions.
  The workflow now uses the current v7 checkout and setup-node actions; both
  subsequent push- and PR-triggered runs passed without that annotation.
- The integrated database/showroom candidate passed 333 tests (19 files),
  TypeScript, ESLint, client + SSR builds, and the disposable-MySQL importer
  integration run. PR #2 and PR #8 checks were pending at the time of this
  report update.
- Playwright Chromium inspection covered the homepage, Virtual Showroom, and
  completeness admin screen at 1440px and 390px widths. Homepage and showroom
  had no horizontal overflow, broken `<img>` elements, or browser/page errors.
  The existing navy/champagne/ivory palette, serif headings, and navigation
  remain intact. Showroom aircraft cards still show poster-image placeholders
  where approved media is unavailable; this is a known #5 product gap, not
  replaced with guessed imagery. The new dashboard uses the same dark/navy and
  gold visual system and keeps its API key in an input.
- Issue #7's MySQL-backed importer integration coverage is implemented and
  locally verified; hosted CI is the remaining gate. Issue #6's rights-checked
  database media integration remains open. Existing #3–#5 remain open.

## Resume and database migration

- Resumed from the local import commit `a4810c7`; the initial worktree baseline
  had 44 changed paths. PR #1 subsequently captured the application import and
  migration changes as a 352-file pull request. The current database work is on
  `feature/aviation-intelligence-database`; PR #1 is not merged.
- The existing Compose MySQL container had exited, but its named data volume was
  present. Restarted it with `npm run db:up` and reused the volume; no volume,
  database, or existing rows were deleted.
- The local database already contained the Drizzle migration table and
  application tables. The `aircraft` table contained zero rows at inspection.
- `npm run db:migrate` completed successfully, including the Drizzle migration
  and all seven supplemental migrations (authentication, exchange, escrow,
  charter, media management, market intelligence, and private office). The
  migration handlers are safe to rerun and did not insert demo records.
- `GET /api/health` returned HTTP 200 with `{"status":"ok","database":"connected"}`.
  This endpoint checks out a MySQL connection and pings it; it is not a
  success-shaped health stub.
- `GET /api/aircraft` returned HTTP 200 with an empty list, consistent with the
  verified zero-row local aircraft table. No production or external database
  was contacted.

## PR #1 resume-baseline validation

- `npm run lint` — passed.
- `npm test -- --run` — passed: 14 test files, 311 tests.
- `npm run type-check` — passed.
- `npm run build` — passed for browser and SSR bundles.
- Build advisories remain: the main minified client chunk is about 1.46 MB
  (above Vite's 500 kB advisory threshold), and Rollup removed two dependency
  annotation comments from Zod. Vitest also reports a deprecated `poolOptions`
  configuration.
- Browser automation with headless Chromium verified `/` and
  `/aircraft-exchange` return HTTP 200, render their expected titles/headings,
  and produce no browser page errors. Scrolling the home page rendered its
  featured aircraft, global map, ownership economics, charter, and advisory
  sections. The ivory/navy/gold styling and aircraft photography remain
  present. At a 390 px viewport, the home page had no horizontal overflow.

## Git and secret handling

- `.env` exists only as local configuration; it is ignored by `.gitignore` and
  is not tracked. No database `config.json` exists in the workspace; that
  filename is also ignored. The PR #1 follow-up clears password values from
  `.env.example` and makes Compose require explicit local credentials.
- Build output, dependencies, and local database files are ignored. The Compose
  database publishes only on loopback.
- No production deployment, DNS change, paid service, or external database was
  used.

## Directive 028 — database media adapter resume

- Added a public, non-admin `/api/media/catalog/:aircraftId` projection that
  requires exact aircraft ID and confirmed model, exact category, approved workflow
  status, approved publication rights, showroom/public scope, territory coverage,
  a current rights window, source URL, copyright holder, and an approved storage
  path. It returns no asset for missing or invalid metadata and never uses a
  staging/private path or a different aircraft as fallback.
- Added 10 focused Vitest cases for exact identity/category and rejection of
  wrong model, unverified model, pending/restricted rights, expired rights,
  wrong scope/territory, missing provenance, and cross-aircraft fallback.
- Updated Vitest worker configuration from the removed `poolOptions` shape to
  Vitest 4 top-level `pool`, `minWorkers`, `maxWorkers`, and `isolate` settings.
- Validation on 2026-12-04: lint passed; 343 tests across 20 files passed;
  type-check passed; browser and SSR production builds passed; the disposable
  MySQL aviation importer integration passed. The build retains the existing
  oversized client-chunk advisory and Zod Rollup comment advisories.
- Desktop/tablet/mobile screenshots for this new API projection are not yet
  added because it does not add public media to the static showroom: its public
  result remains empty without approved database records, and no approved OEM
  media or screenshot evidence was fabricated.

## Outstanding items

- The local transactional aircraft table has no listings. The public listing
  endpoint therefore has no live-looking inventory to display; no records were
  fabricated or seeded during migration.
- Production database credentials and auth/email/admin secrets were not
  available and were not tested. Supply them through the production secret
  manager before enabling those integrations.
- The bundle-size and Vitest configuration advisories above remain for a
  separate, scoped follow-up.
- GoDaddy-hosted media and consent resources remain external presentation
  dependencies, as documented in [ARCHITECTURE.md](./ARCHITECTURE.md).
- Aircraft photography, Virtual Showroom, Cabin Dimensions, and Mission Studio
  work is handed off in [ROADMAP.md](./ROADMAP.md); this infrastructure task did
  not redesign those surfaces.

## Directive 025 showroom feature branch

Base revision `786d1e8` on `fix/local-mysql-migrations` contains the imported and
validated application. The default `main` branch contains the initial README.

Headless Chromium exercised the King Air 360, Citation Latitude, and G700
at 1440 × 1000, 834 × 1112, and 390 × 844. It verified model headings, passenger
selection, metric units, incrementing height, entering and exiting fullscreen,
and horizontal fit. The comparison diagrams shared one viewBox for the flagship
models. Map zoom controls and the Ownership Intelligence route rendered at
each viewport. A New York to Miami trip returned Mission Studio results.
Nine cabin screenshots were captured in the task workspace.

Manufacturer references for cabin dimensions and G700 range are available on
the [King Air 360](https://beechcraft.txtav.com/en/king-air-360),
[Citation Latitude](https://cessna.txtav.com/en/citation/latitude), and
[G700](https://www.gulfstream.com/en/aircraft/gulfstream-g700/) product pages.
The cabin rendering remains illustrative. It does not establish installed seat
geometry or operational clearances. Authentic gallery and floor-plan content
depends on approved registry records. Production-backed buyer workflows,
complete media provenance and integrity, and exhaustive navigation coverage
remain unverified.

The exported local media directory contains 66 raster images. A decoder
integrity check found zero unreadable files and SHA-256 grouping found zero
identical copies. This check covers local raster bytes. Remote assets and
visually similar images require registry review.

## Directive 026 flagship cabin review

- Chromium exercised King Air 360, Citation Latitude, and G700 at 1440 × 1000
  desktop, 834 × 1112 tablet, and 390 × 844 mobile. Tablet and mobile
  captures used 2× device resolution.
- Desktop coverage included 5 ft 4 in, 5 ft 10 in, and 6 ft 2 in in each
  model, both passenger figures, both postures, and both unit systems. The
  tablet and mobile runs repeated both figures, postures, and units at 5 ft
  10 in. A standing subject who exceeds the published cabin height moved
  beside the section while retaining the requested height.
- Validated the common SVG viewport and equal rendered scale across the
  comparison columns. Verified metric height, width, and cabin length,
  pose selection, asset decoding, fullscreen exit, and page overflow.
- Captured 18 original-resolution PNGs for private review, covering a seated
  and standing view for each model and breakpoint. The review index and
  screenshots live in the ignored Cloud workspace QA directory.
- Vitest passed 321 tests, including three checks that the offline render
  inputs match the public aircraft dimension catalog. Type checking, lint,
  and the production build passed.
- The seat placement, interior finishes, and passenger images are
  illustrative. The feature reports the published centerline dimension
  and does not certify seated headroom. See `MEDIA_ACQUISITION.md` for the
  rights hold and unresolved G700 source files.

## Directive 034 — Altivelor One member preferences

- Added an additive migration for per-user `member_preferences` and
  `member_consent_events`, linked to the existing auth `user` table. Migration
  generation and local application passed; both new tables were confirmed in
  the development schema. The disposable-MySQL aviation importer regression
  also passed after this migration.
- Added authenticated member GET/PUT/DELETE APIs. User identity comes only from
  the Better Auth session. Unknown fields (including caller-supplied `userId`)
  are rejected. Consent defaults are off; state changes are recorded with
  policy version; export is scoped to the current account; deletion removes
  only member preferences and consent history.
- Focused validation passed: 15 preference and API tests, TypeScript, and ESLint.
  The signed-out member route captured successfully at desktop/tablet/mobile.
- Authenticated live API/browser verification could not run because the local
  environment has no `BETTER_AUTH_SECRET`; the protected endpoint returned 503.
  Do not place the secret in source or ask for it in chat. Complete authenticated
  two-account browser verification after the operator configures it locally.
- The saved home-airport IATA preference does not prefill Mission Studio: the
  existing city data uses metro-center coordinates and has no authoritative
  airport mapping. Mapping airport codes to metro centers would misrepresent
  route distance, so this remains an explicit integration gap.
- After deferring the below-fold homepage map and ownership chart and removing
  duplicate loader/page imports, the client entry bundle is 498.47 kB (below
  Vite's 500 kB advisory threshold). The route-import warnings are resolved.
  Zod 4 Rollup annotation notices remain upstream dependency warnings; Rollup
  removes those comments and both production builds succeed.
- Post-change validation passed lint, TypeScript, all 369 tests, and client/SSR
  builds. Playwright captured home at desktop, tablet, and mobile with no page
  errors, broken images, broken links, or document overflow; the map and chart
  rendered after client loading.

## Directive 043 — academic demonstration mode

- Added the opt-in `VITE_ACADEMIC_DEMO` mode with 24 openly licensed Wikimedia Commons exterior photographs (creator,
  licence and source recorded per file), labelled synthetic exchange listings, and a local `/api` layer for sample journeys.
  The Falcon 10X keeps its labelled original illustration. See the Academic demonstration mode section of `ARCHITECTURE.md`.
- Visual audit in demo mode across 76 route/viewport combinations: 0 placeholder panels, 0 broken images, 0 slot defects.
- Browser journeys (exchange search to inquiry, buyer, seller, market estimator data, mandates, escrow sample): all pass and no
  write request reached the server.
- Fixed two mobile overflows found by capture (escrow watermark, exchange listing tab bar).
- Not done: regenerated or redrawn human figures (existing generated passenger renders retained), 3D or walkthrough assets,
  and any change to verified-media or listing-approval rules.

## Directives 045–047 validation (2026-12-05)

- Lint clean; `tsc --noEmit` clean; 484/484 Vitest tests; `npm run build` passes with and without `VITE_ACADEMIC_DEMO`.
- Real-browser sweep (Chromium, 26 routes × desktop 1440 and mobile 390): no crash screens, broken images, horizontal overflow or page errors. Auth routes return 503/429 because the auth service secret is not provisioned (expected).
- Homepage click-through: 17 internal links, 3 hero CTAs and a featured-card link verified; seller form filled and submitted with confirmation (demonstration mode, local API).
- Screenshots viewed and inspected: `qa/screenshots/directive-046/`.

## Directive 062 review

The local integrated build passed 602 unit tests, type-check, lint and production build. At viewport widths 390, 834 and 1440, browser checks followed each homepage destination through a customer action: open a listing dossier, get a Chicago–Miami recommendation, enter seller details, change the ownership model, open a charter proposal form and enter member signup. These are scripted checks. A first-time buyer study remains open. Full-page captures are in qa/evidence/directive-062.

The private staging smoke workflow provisions an isolated MySQL database, submits a synthetic request twice, checks the reviewer receipt and checks role enforcement. scripts/verify-private-viewing.mjs additionally tests the buyer path in Chrome against that stack. Workflow results are attached to PR #36.

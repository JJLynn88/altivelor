# Altivelor QA report

## Resume and database migration

- Resumed from the local import commit `a4810c7`; the pending migration work
  comprised 44 changed paths (including all files inside untracked directories).
  There was no migration branch or pull request yet.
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

## Validation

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
  filename is also ignored. `.env.example` contains local-only development
  defaults and names of optional server-side secrets, not live credentials.
- Build output, dependencies, and local database files are ignored. The Compose
  database publishes only on loopback.
- No production deployment, DNS change, paid service, or external database was
  used.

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

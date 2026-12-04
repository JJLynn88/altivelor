# Altivelor roadmap

## Infrastructure handoff — 2026-12-04

Completed locally and validated:

- Restored the existing local MySQL volume without resetting it.
- Applied the Drizzle schema migration and all supplemental table migrations.
- Verified `/api/health` against a live MySQL connection.
- Passed lint, all 311 automated tests, TypeScript checks, and client/SSR builds.
- Inspected the home page and Aircraft Exchange in Chromium at desktop and
  mobile widths; the existing luxury visual system remains intact.
- Documented remaining validation limits and dependencies in
  [QA_REPORT.md](./QA_REPORT.md).

The local database currently has no aircraft listing rows. Do not populate it
with invented inventory or replace the separate showroom catalogue with
transaction records.

## Codex ownership: product improvements

Take these as focused follow-up work. Preserve the existing React/Vite/TypeScript
architecture, visual design, real assets, and data boundaries; inspect source
and tests before changing behavior.

### Aircraft photography

- Audit current aircraft image slots, local assets, and media-plugin resolution.
- Identify missing, duplicated, outdated, or poorly cropped photography and
  improve responsive presentation without removing original assets.
- Keep media loading in the existing `export-plugins/` integrations. Verify
  usage rights and provenance; do not copy vendor URL customer/session
  identifiers into source, logs, or documentation.

### Virtual Showroom

- Review the catalogue and provenance in `src/lib/showroom-data.ts` separately
  from MySQL listing/transaction data.
- Improve aircraft discovery and detail presentation using existing showroom
  records and supported media slots; keep demonstration records clearly
  identified.
- Add focused tests for any new filtering, selection, or display behavior.

### Cabin Dimensions

- Audit how dimensions are sourced, formatted, and compared across showroom and
  public listing data.
- Improve clarity and responsive comparison while preserving units and
  unavailable-data states. Do not reveal private listing or seller-supplied
  fields in public API responses.

### Mission Studio

- Review the existing mission-planning flow, map rendering, and
  `src/tests/mission-studio-algorithm.test.ts`.
- Improve usability and mission results without replacing the current map/data
  integrations or changing aircraft source-of-truth boundaries.
- Add focused tests for calculations and user-visible edge cases.

## Separate follow-ups

- Address the oversized browser bundle and deprecated Vitest `poolOptions`
  configuration without weakening checks or changing the site architecture.
- Review external GoDaddy-hosted media and consent resources before any public
  release.
- Populate a development aircraft inventory only from explicitly authorized,
  appropriately classified data; never treat demo fixtures as live listings.

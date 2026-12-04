# Altivelor roadmap

## CTO Directive 027 — infrastructure status

Completed on the database feature branch:

- Added the normalized MySQL/Drizzle aviation catalog and field-level source
  revision tables; existing listing and showroom sources remain separate.
- Added an evidence-hash-checked, transactional JSON import command and an
  `X-Admin-Key`-protected completeness dashboard. No aircraft data was imported.
- Added GitHub Actions for fresh-MySQL migrations, tests, type-check, ESLint,
  and client/SSR builds. PR #1 now requires caller-provided local DB passwords;
  the branch has not been merged.
- Reviewed PR #2 against the shared base. Its static customer-facing resolver
  is compatible with the database model but is not yet connected to the
  persistent media registry.

Prioritized work remaining:

1. **P0 — Founder review:** review PR #1 and the database follow-up CI runs;
   do not merge without founder approval.
2. **P1 — Verified flagship catalog:** use the importer with approved
   manufacturer/regulator evidence for King Air 360, Citation Latitude, and
   G700. Keep unsupported fields pending and import no live listings.
3. **P1 — Secure verification operations:** add authenticated curator actions,
   immutable review attribution, and dispute resolution beyond the current
   ingestion command and read-only dashboard.
4. **P1 — Media registry integration:** connect rights-approved database media
   records to the PR #2 resolver and preserve exact-model, category, source,
   and publication-scope checks (#6).
5. **P1 — Importer CI coverage:** add disposable-MySQL integration tests for
   idempotency, source revisions, conflict rollback, and evidence validation (#7).
6. **P2 — Source connectors and coverage:** add approved source adapters and
   expand model coverage only after flagship identity, provenance, and QA gates
   (#4).

Track product handoff and database integration in GitHub Issues #4–#7. Preserve
the existing design, keep source evidence private, and do not fabricate aircraft
information or publish unapproved media.

## Initial migration baseline — 2026-12-04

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

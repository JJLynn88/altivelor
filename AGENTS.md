# Repository guidance

## Project shape

- Preserve the current Altivelor site and its React/Vite/TypeScript architecture;
  do not replace it with a new implementation.
- Keep aircraft showcase/intelligence data in `src/lib/showroom-data.ts` and
  transaction/listing storage in the MySQL schema/API layer. Keep demo seed
  records clearly identified as demo data.
- Keep authored page content in `src/content/pages/` and validate it through the
  existing content schema/plugin flow.
- Use the existing `export-plugins/` media and content integrations rather than
  introducing duplicate loaders or hard-coded fallbacks.

## Secrets and customer data

- Never commit `.env`, database `config.json`, API keys, session tokens, customer
  submissions, or generated local data. `.env.example` must contain names and
  safe defaults only.
- Do not put server secrets in `VITE_*` variables; Vite exposes those to
  browser code.
- Do not replace real aircraft records with seed/demo records or expose private
  listing fields in public endpoints.
- Treat vendor media URLs containing customer/session identifiers as internal
  metadata. Do not copy those identifiers into logs, documentation examples, or
  newly authored source.
- Import technical specifications only through `npm run db:aviation-import`
  with the exact source document staged outside Git. The importer validates the
  document hash and records one source revision per field value; leave new
  values pending until an accountable verifier and verification time are
  provided.
- `av_required_spec_fields` defines completeness denominators. The admin
  completeness page and API require `X-Admin-Key`; do not add public routes that
  expose owners, seller data, listing details, or transaction prices.
- Keep database-backed catalog/media publication separate from the static
  showroom until an approved resolver adapter is implemented. Do not seed
  sample aircraft or represent test fixtures as real inventory.

## Changes and validation

- Prefer small changes that fit existing component, API, and schema patterns.
- Add focused tests for behavior changes. Run the relevant test file(s), then
  `npm test -- --run`, `npm run type-check`, and `npm run build` when practical.
- Run `npm run lint` for source changes. Do not commit generated output,
  `node_modules`, caches, archives, or the database itself.
- Update `ARCHITECTURE.md` when runtime boundaries, integrations, or data
  ownership change. Record validation outcomes in `QA_REPORT.md` when changing
  the migration/verification baseline.

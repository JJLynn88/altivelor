# Aviation specification ingestion and completeness

## Data boundary

The pipeline imports model/variant-level technical specifications into MySQL.
It does not read or replace the customer-facing showroom catalogue in
`src/lib/showroom-data.ts`, and it does not create aircraft, owners, listings,
asking prices, or transaction records. No aviation records are seeded by this
change.

## Repeatable source import

Prepare a JSON batch and a local copy of the exact source document in the same
private directory. The batch identifies the manufacturer, family, model,
variant, source publisher and HTTPS URL, source revision label, retrieval time,
required field keys, and field values. Every field has its own row and points to
the source revision; the local evidence-file path is used only to verify the
document hash and is never stored in MySQL.

Before any database write, the importer verifies that the evidence file is
within the batch directory and that its SHA-256 matches the declared revision.
The source revision label is immutable: reusing it with a different hash or
different field values fails. Re-importing identical content is a no-op.
Changed values require a new source revision and preserve the previous field
revision as history.

```sh
npm run db:aviation-import -- /private/staging/<batch>.json
```

Run this only with `DB_*` values pointed at an isolated development/staging
database. Keep downloaded evidence and batch files outside Git. Imports default
each value to `pending`; a value may be marked `verified` only when both the
verifier identity and verification timestamp are supplied. A source citation or
document hash alone does not establish verification.

The CI integration test creates a uniquely named disposable MySQL schema and
uses only synthetic fixture data (not aircraft or manufacturer specifications):

```sh
MYSQL_ROOT_PASSWORD=<local-test-root-password> npm run db:aviation-import:test
```

Set `DB_HOST` and `DB_PORT` for the local MySQL service. The test applies all
migrations, verifies repeat imports, source revision history, transaction
rollback on conflicts, and rejection of invalid or out-of-directory evidence.
It drops its schema and removes its temporary evidence files on completion.

`requiredFields` defines the expected fields for a variant and is the denominator
for completeness reporting. The admin-only page at
`/admin/aviation-completeness` reads `/api/admin/aviation/completeness`, which
requires the existing `X-Admin-Key` middleware. It reports verified, pending,
disputed, rejected, and missing fields; it does not return aircraft ownership,
seller, listing, or transaction data.

## Operational limits and next work

The importer is a source-controlled, repeatable entry point, not an automatic
scraper or OEM connector. Data owners must review source authority, units,
variant identity, and verification evidence before import. No real manufacturer
records are included. Automated source acquisition, curator approval history,
and integration of approved catalog/media records into public showroom reads
remain tracked in the GitHub issue backlog.

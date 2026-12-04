# Import and QA report

## Import inventory

- Imported the extracted project from `/tmp/altivelor-import/Altivelor` into the
  repository root, including the React/TypeScript source, npm metadata, local
  Airo export plugins, content, public assets, and aircraft data.
- Moved the original archive to `/tmp/Altivelor (5).zip`, outside the Git
  working directory. `*.zip` is ignored as a safeguard.
- The import contains 337 files and approximately 99 MB of extracted content.

## Security and dependency scan

- Scanned text files for common private-key, cloud/API token, and literal
  credential-assignment patterns. No hard-coded credential matches were found.
- Email-like values are static product/demo addresses. The aircraft seed data
  explicitly labels ten records as demo aircraft. No customer submissions or
  populated account records were present in the exported source.
- The MySQL connection details are not present in the archive; runtime config is
  read from `$NOMAD_TASK_DIR/config.json`. Secret values remain environment
  supplied and are excluded by `.gitignore`.
- No `@godaddy/*` package is present in `package.json` or `package-lock.json`.
  The former scoped registry entry was removed from `.npmrc`.
- GoDaddy-related runtime references remain in the media manifest/redirect
  allowlist, the cookie-consent script, domain recognition, and dormant
  Commerce environment-variable compatibility code. `wsimg.com` media and
  cookie resources are external dependencies. Logo media URLs include
  customer/session UUID-style path identifiers; these are not authentication
  credentials but should be reviewed before public release.
- The app's server remains dependent on an external MySQL service and the
  Nomad-style config file. Better Auth needs `BETTER_AUTH_SECRET`; email and
  admin operations need their own server-side secrets. These were not available
  in the import and no production/external database was contacted.

## Automated validation

- `npm ci` — completed with the committed lockfile; 927 packages installed and
  npm reported 0 vulnerabilities.
- `npm test -- --run` — passed: 9 test files, 298 tests.
- `npm run type-check` — passed after removing an unused `lazy` import in
  `src/routes.tsx`.
- `npm run build` — passed for both the browser bundle and SSR bundle.
  Vite reports the existing main browser chunk is about 1.46 MB minified, above
  its 500 kB advisory threshold; dependency comments also generate harmless
  annotation warnings.
- `npm run lint` — does not pass on the imported baseline. ESLint reports
  154 errors and 22 warnings, including missing browser/Node globals, an
  unavailable `no-unsanitized` rule, and unrelated unused-variable/test-
  expression findings. These span the source and ESLint config; they were not
  broadly rewritten as part of this migration.
- `git diff --cached --check` reports inherited whitespace in several imported
  files. No broad formatting-only rewrite was applied.

## Preview

- Vite development server is running on port `5173`.
- `GET /` — HTTP 200; serves the client shell.
- `GET /__ssr/preview` — HTTP 200; server-rendered page includes Altivelor
  content.
- A local logo media slot resolves successfully through the media plugin.
- `GET /api/health` currently returns HTTP 500 because the external MySQL
  config file is unavailable. No database or production service was contacted.
- This is a local preview only; no domain or production deployment was changed.

## Git safety

Before commit, verify the staged change excludes `.env`, config files,
`node_modules`, build output, caches, archives, and credentials. This report
does not certify operation of unauthenticated production integrations.

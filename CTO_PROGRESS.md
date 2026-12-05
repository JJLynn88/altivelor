# CTO Progress - Directives 031-034

## Resume point

- Branch: `integration/directive-029`
- Current branch: `integration/directive-029`; latest committed base for Directive 034 work: `01e3471` plus integrated lifecycle specification commits.
- Open PRs include #1, #2, #8, #9, and #12; Issues #3, #4, #5, #6, #10, #11, #13, and #14 remain open.
- The database and showroom branches are already integrated in this branch's ancestry. No separate Directive 031 document was found during this resume.
- No public deployment, DNS change, spending, credential exposure, or regulated financial activation authorized.

## Completed

- 2026-12-05 (Directives 042/043): merged PR #22; reconciled the homepage so featured cards use exterior photo, then the labelled exterior illustration; added the private academic demonstration mode (open-licence photos with recorded provenance, synthetic labelled listings, local API for sample journeys). Production safeguards unchanged. See `QA_REPORT.md`.

- 2026-12-04: Resumed and confirmed `fix/local-mysql-migrations` and `feature/aviation-intelligence-database` are already ancestors of the showroom branch.
- 2026-12-04: Added and validated the rights-gated database media catalog adapter on the existing showroom branch.
- 2026-12-04: Migrated Vitest worker configuration from deprecated `poolOptions`.
- 2026-12-04: Passed lint, 343 tests, type-check, browser/SSR builds, and disposable-MySQL importer integration.
- 2026-12-04: Fixed the live `media_assets` schema upgrade and verified the public media route returns HTTP 200 with no records; no data was fabricated.
- 2026-12-04: Playwright captured 15 desktop/tablet/mobile images. Every tested page passed HTTP 200, with no broken images, horizontal overflow, or page errors.
- 2026-12-04: Fixed one broken private-office image slot and Mission Studio tablet overflow found by browser QA.
- 2026-12-04: Split eager route imports and added vendor chunking. The main client chunk dropped from 1.46 MB to 474.65 kB, below the 500 kB advisory.
- 2026-12-04: Post-split validation passed lint, 343 tests, type-check, and all 15 desktop/tablet/mobile captures.
- 2026-12-04: Mission and city edge suites passed 62 tests across 2 files.
- 2026-12-04: Ownership model provenance labels were added and 171 ownership fixtures passed across 4 suites.
- 2026-12-04: Captured 81 pre-fix route/viewport screenshots. The browser audit found two mobile horizontal-overflow cases and 18 route/viewport form-label findings; no broken images, broken links, non-200 page responses, or page exceptions.
- 2026-12-04: Fixed mobile overflow on Ownership Intelligence and Charter Network; associated shared and page-specific form controls with accessible labels.
- 2026-12-04: Updated the Playwright capture harness to scroll through lazy content without smooth-scroll delays, stabilize unauthenticated auth routes, and support targeted routes and output directories.
- 2026-12-04: Captured the post-fix site across 84 desktop/tablet/mobile route views. All 84 passed HTTP, overflow, broken-image, broken-link, form-label, and page-exception checks. The summary still records expected console noise from unavailable auth services and deliberately nonexistent QA routes.
- 2026-12-04: Final lint, type-check, 351 tests, client build, and SSR build passed. Build retains dependency annotation and existing route-chunk warnings.

## Rolling backlog

| ID | Task | Status | Evidence / blocker |
|---|---|---|---|
| 1 | Create isolated integration branch | completed | `integration/directive-029` from e9e450c |
| 2 | Verify branch ancestry and conflicts | completed | Both database branches are ancestors of the showroom branch |
| 3 | Capture PR and issue review state | completed | PR #1/#2/#8 and issues #3–#6 reviewed |
| 4 | Install Playwright/Chromium development tooling | completed | Playwright 1.65.2 and Chromium 159 installed; 0 npm vulnerabilities |
| 5 | Capture desktop/tablet/mobile QA screenshots | completed | 81 pre-fix and 84 post-fix route/viewport captures in `qa/screenshots/directive-031/{before,after}` |
| 6 | Improve cabin passenger proportions and lighting | pending | Current geometry remains explicitly illustrative |
| 7 | Improve aircraft-specific cabin seating/materials | pending | Requires approved geometry or clearly labeled illustration |
| 8 | Audit cabin dimensions against public catalog | pending | Existing cabin spec tests provide a baseline |
| 9 | Improve Mission Studio destination validation | completed | 62 Mission/city tests pass, including domestic, transatlantic, antipodal, zero-trip, passenger and budget edges |
| 10 | Improve geodesic global map behavior | pending | Preserve existing map integration |
| 11 | Complete aircraft comparison interactions | pending | Preserve existing shared scale |
| 12 | Complete Ownership Intelligence assumptions | completed | Added distinct verified/user/estimate/profile labels; 171 ownership tests pass |
| 13 | Complete buyer onboarding workflow | pending | No live identity or regulated services |
| 14 | Complete seller onboarding workflow | pending | No live inventory or transaction activation |
| 15 | Complete protected introduction workflow | pending | Preserve approval boundaries |
| 16 | Complete private transaction rooms | pending | Keep financial/escrow actions inactive |
| 17 | Resolve oversized client bundle | completed | Main client chunk reduced from 1.46 MB to 474.65 kB |
| 18 | Resolve Zod Rollup annotation warnings | pending | Warnings originate in Zod 4 dependency comments; no application behavior issue confirmed |
| 19 | Improve accessibility and keyboard states | in progress | Form labels and searchable/upload/calendar controls are now accessible; deeper keyboard and screen-reader review remains |
| 20 | Improve responsive layout coverage | completed | All 84 post-fix viewport captures passed the horizontal-overflow check |
| 21 | Review security headers and public projections | pending | Preserve private listing boundaries |
| 22 | Resolve remaining TypeScript editor diagnostics | pending | Workspace diagnostics currently clean |
| 23 | Expand comprehensive regression coverage | pending | 343 tests currently pass |
| 24 | Run migration and fresh-MySQL regressions | pending | Local integration passed previously |
| 25 | Prepare reviewed integration pull request | in progress | PR #9 is open; this update is intended for that branch. Hosted checks have not yet reported |
| 26 | Obtain and document approved OEM media permissions | blocked | No verified media permissions available |
| 27 | Import 150+ aircraft records from approved sources | blocked | No source documents or accountable verifiers staged |
| 28 | Resolve Issue #7 with hosted CI evidence | completed | Issue #7 is closed; PR #9 currently reports no checks |
| 29 | Resolve Issue #6 with browser evidence | blocked | No approved registry records or media permissions; QA screenshots only confirm the current pending-media state |
| 30 | Close CTO release gate with evidenced scores | blocked | No unsupported 98+ claim will be made |

## Directive 032 — visible showroom imagery

- Added a Vite virtual media-manifest module so the showroom can load the existing local/generated cabin assets without importing `/airo-media.json` as browser JavaScript.
- Added exact-model illustrated cabin coverage for all 25 showroom aircraft.
- Strengthened the card provenance badge to state “Illustrative cabin / Not verified photography.”
- Added priority-turboprop coverage assertions for King Air 260, King Air 360, King Air 360ER, Pilatus PC-12 NGX, TBM 960, and Piper M600/SLS.
- Captured 27 route/viewport showroom screenshots covering the catalog plus six priority turboprops and three flagship models. All passed HTTP, horizontal overflow, broken-image, broken-link, form-label, and illustration-count checks.
- The catalog acceptance check proves 25/25 illustration images loaded at desktop, tablet, and mobile. This is original/local generated imagery, not commercially authorized aircraft photography.
- Extended the remaining 19-model route matrix and captured 54 desktop/tablet/mobile detail views; all passed with no broken images or horizontal overflow.

## Exact next assignment

Issues #19/#20: build the reviewer dashboard and applicant status UI on top of the new reviewer/status endpoints, then broker credentials and the embeddable badge/QR page. Keep `funds_verified` issuable by nobody until a qualified provider is contracted. Authenticated browser acceptance for member and reviewer flows remains blocked until a founder supplies `BETTER_AUTH_SECRET` through the local secret manager; do not request or commit the secret. Also still pending from #19: duplicate-serial race handling, extracted-field confirmation, autosave, expired-authority tests at the listing level, and a measured step/time funnel.

## Directive 037/038 — listing submission and verification slice

- Seller attestation and `POST /api/exchange/listings/submit`: seller ID plus token must match the listing; a ready draft moves to `pending_review` only, never to verified or public. Readiness lists missing items. Nothing reads `exchange_listings` publicly.
- Opaque public verification IDs (`lst_`, `slr_`, `byr_` + 24 hex) on listings, sellers and buyers; no serial, email or name is derivable. Unique indexes; additive migrations 0004 and 0005.
- Reviewer issuance and revocation (`/api/verification/reviewer/grants[/revoke]`) require a signed-in user with the server-only `isAdmin` flag. Enforced: no self-approval (reviewer vs applicant email), evidence required, payment link never accepted from clients, one-year maximum validity, per-subject dimensions (buyers: identity only; sellers: identity/authority; listings: authority/aircraft identity/records). `funds_verified` cannot be issued. Grant plus audit row are written in one transaction; evidence references are never copied into audit text.
- Altivelor Approved eligibility (`evaluateListingApproval`): requires active authority and aircraft identity under the same criteria version; expiry or revocation removes it immediately. It is eligibility only; it does not publish a listing and is not title, inspection or airworthiness assurance.
- `POST /api/exchange/listings/status` gives the owning seller their status and outstanding items without reviewer or evidence fields. Seller and buyer registration no longer echo raw database error text.
- Validation: 434 tests across 31 files, lint, type-check, client and SSR builds, local migrations and the disposable-MySQL regression all pass. No browser capture was taken for the API-only changes; the seller form attestation checkbox was captured at desktop, tablet and mobile with no overflow or broken images (screenshots kept local, not committed).
- Not implemented: reviewer UI, broker credentials, badge/QR page, applicant correction workflow, appeals, fraud reporting, periodic recheck jobs. Criteria text is unpublished and needs counsel review before any public use of the "Altivelor Approved" name.

## Directive 034 — member preferences and consent slice

- Integrated the two lifecycle specification commits from PR #12 into `integration/directive-029`; PR #12 CI was green. The documents remain specifications, not feature completion.
- Removed deprecated TypeScript `baseUrl` and its `ignoreDeprecations` suppression. `npm run type-check` passes with the installed TypeScript 5.9.3 compiler; editor diagnostics for the touched configuration are clear.
- Added `member_preferences` and `member_consent_events`, both keyed to the existing Better Auth user. Communication preferences default off; consent changes are append-only under normal settings operations.
- Added session-derived GET/PUT/DELETE `/api/member/preferences`. The API ignores no identity field: unknown body keys including `userId` are rejected. Export includes current settings and consent history; deletion removes only that user's preferences/history, not the login account.
- Added member dashboard settings, explicit consent toggles, JSON export, confirmed preference deletion, and accurate empty aircraft/saved-mission states. Home airport remains a private preference and does not change mission calculations because the city database contains metropolitan centers, not airport IATA coordinates.
- Validation: 15 focused member domain/API tests pass; full suite passes 369 tests across 22 files; type-check and lint pass; local Drizzle migration applies; both member tables are present; disposable-MySQL importer regression passes; guest portal screenshots pass at desktop/tablet/mobile; client and SSR builds pass.
- Authenticated local browser/API validation is blocked by `BETTER_AUTH_SECRET` being absent (`better_auth_secret_present=false`). The live endpoint returned 503, while route-level mocked tests cover two-account isolation, default opt-out, consent revocation, export scope, and deletion scope. Founder/ops owner: provide the secret only through the local secret manager, then rerun authenticated browser checks.
- Existing uncommitted screenshots and unrelated showroom page edits were not staged or reverted.

## Test and validation record

- 2026-12-04: lint passed.
- 2026-12-04: 343/343 tests passed across 20 files.
- 2026-12-04: TypeScript passed.
- 2026-12-04: browser and SSR builds passed.
- 2026-12-04: disposable-MySQL importer integration passed.
- 2026-12-04: Final `npm run lint`, `npm run type-check`, `npm test -- --run` (351 tests), and `npm run build` passed.
- 2026-12-04: Directive 032 resolver suite passed 10 tests. Browser captured 27 showroom route/viewport views with zero failures.
- 2026-12-05: Directive 034 member preference suites passed 15 tests; full repository suite passed 369 tests across 22 files. Lint, type-check, client/SSR builds, local migration, and disposable-MySQL importer regression passed. Guest portal captures passed at desktop/tablet/mobile.
- 2026-12-05: Build remains successful with actionable Vite warnings: aircraft detail/compare modules are both statically and dynamically imported, and the largest client chunk is 539.33 kB. Zod Rollup annotation warnings remain dependency-originated.
- 2026-12-05: Removed duplicate static/dynamic imports from aircraft detail and comparison route loaders, then deferred below-fold homepage map/chart modules with reserved SSR space. The duplicate-route warnings are gone; entry chunk fell to 498.47 kB, below the 500 kB threshold. Zod annotation notices remain upstream-only.
- 2026-12-05: Full tests (369/369), lint, type-check, client/SSR builds, and desktop/tablet/mobile homepage captures passed after the split.
- 2026-12-05: Listing creation now requires the seller's registration token (issue #19); buyer mandates are fail-closed and default to `pending_review` until consented, qualified access exists.
- 2026-12-05: Added the reusable verification slice for issues #19/#20: separate dimensions (identity, authority, aircraft identity, records reviewed, funds), scoped and dated grants with live expiry/revocation, issuance controls (authorised reviewer, no self-approval, evidence required, no pay-to-pass), HMAC-signed tamper-evident credentials, and a public `GET /api/verification/status/:subjectId` that returns a whitelisted projection (never funds, reviewer, evidence or serials). Additive migration `0003` applied locally. Full suite 392/392, lint, type-check and build pass.
- Not implemented yet: grant issuance/revocation endpoints and reviewer dashboard, credential/QR delivery, badge/report, spec-document upload with human-confirmed extraction, autosave drafts, co-broker conflict resolution, listing funnel metrics. Verified status is not yet shown on any listing; no listing is marked verified.

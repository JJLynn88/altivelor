# CTO Progress - Directives 031-034

## Directive 057 — showroom acceptance pass (partial)

- **Overhead plans replace the horizontal bar.** `cabin-layout.ts` draws a model-specific overhead plan at the audited cabin length and width; seat and berth counts are computed from the drawn furniture and a test enforces that each default layout equals the published typical seating. Plans are Altivelor concept layouts, not OEM floor plans, and say so. Click or keyboard-select a region to change the scene.
- **Multi-zone tours (17 new concept scenes, 23 total):** G650ER (5 scenes, 2 layouts), G700 (4, 2), Global 7500 (3, 2), Falcon 10X (4, 2), Citation Latitude (3, 1), King Air 360 (3 incl. flight deck, 1). Scenes were prompted per model (Falcon's very large windows, narrow King Air and Latitude cabins, round G700 table) and eyeballed; none verified against real interiors. Several plan areas have no scene yet (e.g. Global 7500 aft divan, Falcon aft club).
- **Sidebar and controls:** Virtual Tour, Cabin Configurations (cards with plan and counted seats, "Use this layout"), Floor Plan, Specifications (with audited-field count and compare link), Ownership Intelligence (indicative costs + links), Exchange Eligibility (model, not a listing), fullscreen, shortlist (persisted), sandbox private-viewing request (stored in browser only). 
- **Head clearance:** height slider, standing/seated, to-scale cross-section at the audited cabin size, live status text; King Air correctly cannot stand a 70 in person. **The figures are simple anatomical silhouettes, not the photoreal people the founder wants**; the older cutaway figures in `AltivelorCabinExperience` are unchanged. Seated clearance is an estimate.
- **Shared resolver:** all pages/components now import media via `aircraft-assets.ts` and build aircraft URLs with `aircraftPath/comparePath/ownershipPath/charterPath`; a test fails if any page or component bypasses them.
- **Validation:** lint, type-check, 559 tests, build; Chromium 60 checks (six flagships, deep links, config switch, panels, shortlist persistence, viewing sandbox, missing image, mobile 390 no overflow); screenshots in `qa/screenshots/directive-057/` (viewed G700 1920, plan/clearance, Falcon configs). Found and fixed: SVG text scaling, label overlap, invisible-click bug, non-interactive preview plans.
- **NOT complete, so no aircraft is marked complete:** 19 other models still have one illustration, a plain auto-generated seating plan and no hotspots/configs; photoreal figures; legacy schematic still in showroom Exterior tab/gallery/floor-plan fallback (technical, labelled); `ListingMedia`, compare pages and cabin cutaways render their own visuals; OEM floor plans/360s unavailable; directive 053 header rewrite still unapplied; catalog 150+ at 30.
- **Next:** remaining 19 showroom models' tours (batches by class), photoreal figure approach, header/nav (053), compare-page cabin data from the shared plan.

## Directives 054–056 — asset consistency and virtual tour (in progress, not complete)

- **Single source of truth started:** `src/lib/aircraft-assets.ts` classifies every asset (legacy / in-review / approved / publish-ready), gates customer-facing use (strict mode shows only publish-ready; none exist yet), and owns aircraft link builders. `showroom-data.ts` stays the one source for specs, dimensions and floor-plan configs. Catalog status vocabulary now matches.
- **Virtual tour v1:** `src/components/CabinTour.tsx` + `src/lib/cabin-tour.ts`, mounted on every `/virtual-showroom/:id`. Hotspots, thumbnail strip, previous/next, fullscreen, selectable configuration, floor-plan strip that highlights and selects the current zone, sourced dimensions panel, URL deep links (`?config=&zone=`), keyboard arrows, missing-image fallback, labelled "not photography · not a 360° panorama". Chromium: 20 checks pass at desktop and 390px mobile (after fixing a real mobile overflow); screenshots in `qa/screenshots/directive-055/` (viewed 1920). Lint, type-check, 554 tests pass.
- **Coverage, honestly:** only the **G650ER** has a multi-zone tour (5 original concept scenes, two concept configurations). The other 24 aircraft show a single zone from their existing exact-model cabin illustration; none of those has hotspots or alternate configurations. I did not yet do G700, Global 7500, Falcon 10X, Latitude or King Air 360 as multi-zone tours. The G650ER scenes are generic large-cabin concepts, not verified to the real G650ER interior; capacity for the stateroom layout is shown as "Not sourced".
- **Not done (still pending from 054/055/056):** route-by-route replacement audit (`AircraftExteriorIllustration`/`CabinLayoutSchematic` still render in the showroom detail Exterior tab, gallery and floor-plan fallbacks, labelled technical; `ListingMedia`, compare and cabin-cutaway pages not yet moved to the shared module); legacy-class cartoon cabin cutaways and human figures are unchanged (figure realism upgrade not started); OEM floor plans/360s unavailable; shortlist/viewing inquiry exist in older code but are not wired into the new viewer; no per-aircraft ownership panel in the tour. Directive 053 header/nav rewrite is also still not applied.
- **Next:** multi-zone tours for G700, Global 7500, Falcon 10X, Citation Latitude, King Air 360; migrate remaining pages to `aircraft-assets`; then the human-figure upgrade.

## Directive 052 — accuracy, security, auth, server persistence

- **Auth blocker resolved locally:** a random dev-only `BETTER_AUTH_SECRET` (and `DOCUMENT_ENCRYPTION_KEY`) were generated into the gitignored `.env` without being displayed. Sign-up and session round-trip against MySQL works; login routes no longer return 503. **Founder action still required for any non-local environment:** generate each value with `openssl rand -hex 32`, store them in the hosting secret manager (never in Git or `VITE_*`), and set `BETTER_AUTH_URL`. Do not reuse the local values.
- **Server-side transaction rooms** (migration `0006`, five `tx_*` tables): session-derived identity, rooms invisible (404) to non-participants, providers attached only by an administrator, owner consent plus per-document sharing, AES-256-GCM ciphertext at rest bound to room/document (fails closed without a key), content-sniffed PDF/PNG/JPEG only, 10 MB cap, admins cannot read document bytes, append-only audit including downloads, owner export/delete, dedicated upload rate limit. Validation: 11 unit tests plus `scripts/verify-transaction-room-api.mjs`, 32 checks with four real accounts against MySQL (including ciphertext-at-rest in the DB), all pass.
- **Not done / not commercial-ready:** the `/transaction-room` page is still the in-browser sandbox and is not wired to this API; no malware scanning, no key rotation tooling or managed KMS, blobs live in MySQL, no email notifications, no per-provider legal onboarding, no e-signature, no penetration test. Demonstration functionality, not commercial readiness.
- **Renderings:** three-state lifecycle (generated / visually-approved / publication-approved). Nothing is publication-approved; that needs a named human. `VITE_REQUIRE_PUBLICATION_APPROVAL=true` hides all concept renderings. G550 regenerated (about 14 windows); Challenger 350 retry did not improve so the original stays with its deviation recorded. Showroom renders have no window-count audit.
- **Discoverability:** `/aircraft-models` searches all 30 rendered models (filter by class, honest labels, no fake links for catalog-only models), linked from the footer and showroom. Library remains 30/150.

## Directive 050 — render library and commercial-partner workflows (in progress)

- Library: 30 of 150 approved distinct models (the 25 showroom renderings + 5 catalog: G450, G550, Challenger 650, Challenger 350, Global 6500). Next gate is 50. `src/lib/model-catalog.ts` holds the catalog (separate from showroom specs and from sale inventory), review metadata, known deviations and a progress counter; images are in `public/media/library/` (155–200 KB each). `model-catalog.test.ts` gates unique ids, shipped files, a 900 KB budget, and that no price/registration/spec fields exist. Reviewed by eye only; the G550 shows about 20 windows vs about 14 real and the Challenger 350 more than real (both disclosed). Catalog models are not yet surfaced in any page and have no audited specs.
- Not yet built: automated rejection/failure tracking, a resolver/UI for catalog entries, human QA sign-off beyond my own review, and the remaining 120 images. This is generation-bound work, continued in batches.
- Transaction room (`/transaction-room`, synthetic sandbox): insurance checklist, validated document metadata, consent-gated per-role sharing, counsel/escrow/title handoff state machine, opt-in renewal reminders, audit trail, export. `src/lib/transaction-room.ts`, 9 domain tests, 10 Chromium checks pass (bad file type rejected, insurer sees only its shared document, counsel sees none, withdrawal removes access, mobile no overflow). Screenshots `qa/screenshots/directive-050/`. Neutral role labels only; McGriff, Chubb, Matt Harding Law and William Mayfield are not named anywhere in the product because no agreement or permission exists. No file bytes are stored or sent; no coverage, funds, title assurance or endorsement is represented.
- Not built: server persistence, real file storage with malware scanning/encryption, e-signature, real notifications, carrier coordination, secure per-tenant auth (blocked on `BETTER_AUTH_SECRET`), partner licensing/compensation records.

## Directive 049 — Partner Alliance (slice 1 of ALTIVELOR_PARTNER_ALLIANCE.md delivery step 3)

- Integrated PR #27 (specification) and began implementation. `src/lib/partner-alliance.ts` is a pure, tested domain core: five fictional demo partners, field-level consent with per-partner allow-lists, idempotent submission, referral state machine (submitted/acknowledged/fulfilled/declined/withdrawn) with actor checks, withdrawal that erases shared data, partner tenant isolation, owner export and deletion, audit events.
- `/partner-alliance` is a private browser sandbox (in-memory, nothing sent anywhere, footer link only so the homepage stays uncluttered): discover, consent and request, owner introduction list with withdraw, partner console preview, export/delete, Mission Studio link. Chromium run: 12 checks pass (required-field rejection, un-consented field hidden from partner, second partner isolated, withdraw erases, partner cannot progress a withdrawn referral, delete, mobile no overflow). Screenshots in `qa/screenshots/directive-049/`. A flaw I found in my first draft (idempotency key derived from typed values) is fixed and covered.
- Validation: lint, type-check, 519 tests pass.
- NOT done: no server persistence or DB migration (needs authenticated sessions, blocked on `BETTER_AUTH_SECRET`, and a schema audit); no Altivelor One integration, alerts, availability calendar, concierge, Reserve invitations/entitlements, partner admin, metrics, or destination-prefilled Mission Studio handoff (the link is plain). Two-account isolation is proven in the domain tests only, not against real accounts. No partner agreement exists; THIRDHOME is not referenced in the product.

## Directive 048B — catalog imagery and specification audit

- Original concept renderings now cover all 25 aircraft (`public/media/renders/<id>.jpg`), each labelled "Altivelor concept rendering · not photography". Prompts named each model's distinguishing features (e.g. Falcon 8X trijet, XLS+ low tail, HondaJet over-wing engines, Vision Jet V-tail). They are AI-generated concepts, not dimensionally exact; I eyeballed each and did not measure fidelity.
- Marketing surfaces (homepage, Exchange, comparison, Mission Studio results, detail hero) show renderings; licensed photos remain secondary in demonstration mode. The technical side-profile drawing is now only in the showroom detail Exterior tab, labelled as an engineering diagram. Mission Studio recommendation cards gained renderings.
- Spec audit: a research agent compared all 25 aircraft with manufacturer pages. Manufacturer-sourced corrections for 14 aircraft are in `src/lib/aircraft-spec-reference.ts` and overlaid in `showroom-data.ts` with verified source refs, so every surface reads one source. Homepage card cabin figures and several descriptions were corrected.
- NOT applied (no usable manufacturer source or ambiguous variant): Hawker 900XP, Learjet 75 Liberty, Vision Jet G2+ (page covers G3), HondaJet Elite II cabin length, Phenom 300E and Vision Jet cabin length, Piper M600 cabin/seats. Max-speed and altitude fields were not compared in code. Some speeds shown on cards may still differ from manufacturer figures.
- Validation: lint, type-check, 508 tests, build; browser sweep unchanged (only auth routes fail, no `BETTER_AUTH_SECRET`). Screenshots in `qa/screenshots/directive-048b/`.

## Directive 048 — homepage refinement (partial; directive text truncated after item 1)

- Hero height cut (about 700 to 500 px at desktop), nav scrim added for Client Login contrast, tighter featured spacing. At 1920×1080 all three featured cards are fully above the fold; at 1440×900 their titles sit at the fold edge. Validation: lint, type-check, 484 tests pass; 3 viewports captured in `qa/screenshots/directive-048/`. The approved reference image was still not available, so no side-by-side comparison has been done.
- Item 2 ("COMPLETE THE AIRCRAFT…") was cut off; not started.

## Directives 045–047 — regression recovery and homepage

- Reconciled the Codespace with `origin/integration/directive-029`. The preview differed from the remote because the demonstration-mode work was uncommitted/unpushed and the dev server pre-dated it; it is now committed and pushed (`a4c130e`, `bd9b171`).
- Integrated PR #23 (superseded in place by the labelled `ListingMedia`, exact-model matching retained), PR #24 (route recovery, now 404-aware) and PR #25 (editorial homepage structure: service strip, full-image cards; adapted to the new renderings).
- `/exchange/seller`: not reproducible on a fresh or cold-cache dev server; the page loads and a filled form submits and confirms in the browser. Most likely cause was a stale dev server whose module graph pre-dated the new component files. Hardened with `lazyWithRetry` (retry once, then a single guarded reload) for every lazy route.
- Fixed a real defect found by the sweep: a missing listing (`/aircraft-exchange/1`) rendered "temporarily unavailable"; it now shows a proper "could not find that page" screen.
- Marketing imagery: schematics removed from marketing cards. Added original labelled concept renderings (G700, Global 7500, Falcon 10X) and a cinematic runway-sunset hero (`public/media/`). Licensed Wikimedia photos remain on catalog/detail pages in demonstration mode only. Falcon 10X has no photograph (pre-production).
- Homepage: new hero, six-service strip, six customer entry points (Mission Studio, cabin visualization, Ownership Intelligence, Altivelor Approved, Altivelor One, Sell Your Aircraft). All 17 internal links and the three hero CTAs were clicked in Chromium.
- Local `dev:demo` script added; tests are now hermetic (`VITE_ACADEMIC_DEMO=false` in Vitest).
- Validation: lint clean, type-check clean, 484/484 tests, client+SSR builds (demo and non-demo; non-demo omits third-party photos). Browser sweep of 26 routes × desktop/mobile: no crashes, broken images, overflow or page errors; only the auth routes fail (503/429) because `BETTER_AUTH_SECRET` is not provisioned. Screenshots: `qa/screenshots/directive-046/` (1920×1080, 1440×900, 390×844).

### Remaining deficiencies (not inflated)

- The founder's reference design was not attached/readable in this session (Directive 047 was also truncated at item 8); the homepage follows PR #25's written description of it. Needs side-by-side review by the founder.
- The renderings are AI-generated concepts: distinct and premium, but not dimensionally exact for each model. They are labelled on every surface.
- Auth-gated flows (login, My Altivelor/Altivelor One) cannot be browser-accepted without `BETTER_AUTH_SECRET`. Altivelor One remains a specification; the homepage tile links to the member area.
- Showroom cabin lengths for some models (e.g. Global 8000: 792 in) disagree with the homepage content and published figures; audit pending (backlog item 8).
- Renderings exist for 3 of 25 models; the rest use licensed photos (demo mode) or labelled cabin illustrations.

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

1. Founder review of the homepage against the reference; apply corrections.
2. Generate distinct concept renderings for the remaining 22 models (Mission Studio/Exchange cards), then audit showroom cabin dimensions against public catalogs.
3. Resume Issues #19/#20: reviewer dashboard, applicant status UI, broker credentials and the embeddable badge/QR page. `funds_verified` stays unissuable until a qualified provider is contracted. Authenticated acceptance remains blocked until a founder provisions `BETTER_AUTH_SECRET` locally; do not request or commit it.

## Directive 056/057 — resumed work (this session)

- **Track C:** `/verify/:subjectId` public verification page (live status from `/api/verification/status`, never cached, QR code, embeddable link, "Altivelor Approved" shown only when active `authority` and `aircraft_identity` grants exist). Reviewer dashboard and applicant status UI remain pending (need a reviewer queue endpoint; authenticated acceptance blocked on `BETTER_AUTH_SECRET`).
- **Human figures (057 §4):** `src/lib/head-clearance.ts` now has sex-specific adult proportions, 4 ft 6 in–7 ft range, knee-to-ceiling and buttock-knee depth. `HeadClearance` draws male/female standing and seated figures at the cabin's scale; a figure taller than the cabin is clipped at the ceiling with an explicit "cannot stand" message rather than rescaled. Chromium: no page errors or overflow for King Air 360, Citation Latitude, G700 (1440 and 390 mobile); screenshots `qa/screenshots/directive-057/figure-*`. Lint, type-check, 562 tests pass.
- **Still pending (057):** 3D walkthrough, side-by-side identical-scale cross-sections for three aircraft, Mission Studio hand-off into the showroom, exterior gallery/cinematic intro audit, recorded walkthrough, and the 13-category scoring (no scores claimed). `CabinCrossSection` (legacy human figures) is not yet moved to the new proportions.

## Directive 058 — CTO module review and curved cabin envelope

- **PR #30 review (CTO standalone cabin engine, 60d869e):** executed `node --test standalone/cabin-engine/geometry.test.mjs` in an isolated worktree — 6/6 pass. Validation and units are sound; the full semi-ellipse model (ceiling → 0 at the walls) understates off-center clearance versus real flat-floor cabins, so it was **not** wired into the showroom as-is. Full findings posted on PR #30.
- **New shared geometry:** `src/lib/cabin-envelope.ts` — truncated-ellipse cabin envelope (flat floor, closed-form widest-point height) that reduces exactly to the CTO engine when floor width = max width, and adopts its clearance/validation semantics. 11 vitest cases in `src/lib/__tests__/cabin-envelope.test.ts`, including CTO-parity and clearance-dominance checks.
- **Adoption:** `HeadClearance` (live on virtual-showroom detail pages via `CabinTour`) and `CabinCrossSection` now draw the calibrated curved hull instead of the previous ad-hoc quadratic arch / rectangle; centreline clearance indicator is now geometrically exact; disclaimers state the envelope is an illustrative truncated ellipse, not OEM geometry.
- **Validation:** lint, type-check, 573 tests (42 files), client+SSR build all pass. Chromium captures for King Air 360, Citation Latitude, G700 and the identical-scale compare route (desktop/tablet/mobile) in `qa/screenshots/directive-058/` — 0 page errors, 0 overflow, 0 broken images.
- **Follow-up:** migrate `AircraftCabinCutaway` (used by `AltivelorCabinExperience` and `CabinComparisonTool`) onto `cabin-envelope` so all cross-sections share one calibrated geometry source; `CabinCrossSection` remains orphaned (no importers) — either mount or remove it.

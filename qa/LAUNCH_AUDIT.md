# Altivelor launch audit (private demonstration)

Branch `integration/launch-demo`, draft PR #49, base `cto/cabin-publication-gate`.
Code head audited: `9e087ee3924bffd02af98b38325be7636aa5a166`. The audit document and the screenshot set are committed on top of that commit, so the PR head is later and differs only by documentation and images. Nothing was merged to `main` and nothing was deployed.

Every score below comes from behavior I observed in the built application or in CI runs, not from code that compiles. Where I only read source, the text says so. Scores are my judgment, not independently validated results.

## 1. Where the working code lives

`main` is a one-commit stub (`437c9ef`, README only). It is an ancestor of the whole stack.

| Fact | Evidence |
| --- | --- |
| #48 is stacked on #47 | `git merge-base --is-ancestor` is true, and #48 adds 2 commits over #47 (`f8f59f6` to `b0bfe20`) |
| #47 is stacked on `integration/directive-029` | #47 adds 73 commits over it |
| Latest working integration commit | tip of #48, `b0bfe2081a0e892100900ba45f50b01d9f300312` |
| This branch | 13 commits above #48 (section 3), cut from that tip |

Containment of every open PR in the #48 stack (checked with `git merge-base --is-ancestor`):

| PR | Branch | In the stack |
| --- | --- | --- |
| #47, #46, #45, #44, #43, #42, #41, #40, #39, #38, #37, #36, #35, #34, #33, #32 | `codex/*` branches | yes |
| #9 | `integration/directive-029` | yes |
| #8, #2, #1 | `feature/aviation-intelligence-database`, `feature/luxury-showroom`, `fix/local-mysql-migrations` | yes |
| #48 | `cto/cabin-publication-gate` | is the base |
| #31 | `codex/backend-health-smoke` | no (1 commit, `08abec7`, backend health check in CI) |
| #30 | `feature/cto-standalone-cabin-engine` | no (2 commits, standalone cabin geometry and tests) |
| #49 | `integration/launch-demo` | this work |

Open issues (18): #29, #28, #26, #21, #20, #19, #18, #17, #16, #15, #14, #13, #11, #10, #6, #5, #4, #3. They are requirements and directives, not code, so "contained" does not apply. This work closes none of them.

## 2. Gate results at the audited head

| Check | Result |
| --- | --- |
| `npm run lint` | pass (exit 0) |
| `npm run type-check` | pass (exit 0) |
| `npm test` (vitest) | pass, 49 files and 655 tests (baseline before this work: 46 files, 636 tests) |
| `npm run build` | pass, both plain and with `VITE_ACADEMIC_DEMO=true` |
| `npm audit` | 0 vulnerabilities after a lockfile-only `npm audit fix` (before: 1 critical Vite dev-server RCE advisory, 2 high, 2 moderate) |
| GitHub Actions `CI` on `9e087ee` (run 52148995346, dispatched by hand) | success: fresh MySQL migrations, aviation importer against MySQL, lint, tests, type-check, client and SSR build, commercial dashboard access, backup and recovery rehearsal |
| GitHub Actions `Private staging smoke` on `9e087ee` (run 52148998946, dispatched by hand) | success: Docker stack builds, anonymous requests get 401, reviewer reads health with `database: connected`, buyer and reviewer role boundary holds |
| `scripts/verify-demo-journeys.mjs` | 8 of 8 pass in demo mode, zero page errors, zero server writes |
| Full crawl of the built server at head | 122 visits (61 routes at 1440 px and at 390 px): all HTTP 200, 0 page errors, 0 broken images, 0 horizontal overflow, 0 error boundaries, 0 404 URLs |

Notes on what these do not prove:

- PR #49 shows no automatic checks because `ci.yml` only triggers on PRs to `integration/**`, `main` and `feature/**`, and this PR's base is `cto/cabin-publication-gate`. I dispatched both workflows by hand on the branch.
- I could not run Docker in my sandbox. The staging stack evidence is the GitHub Actions run, not something I observed directly.
- I verified sign-in against a throwaway local MariaDB 11.8 (migrated with `npm run db:migrate`), not the MySQL 8.4 that CI and staging use.
- Browser coverage is Chromium only, with 390 px emulation, not real phones.

## 3. Defects found and fixed on this branch

All were reproduced in the built server (not the Vite dev server) before fixing.

| Commit | Defect and impact | Evidence after the fix |
| --- | --- | --- |
| `dfb9a70` | React error 418 on every route: the lazy cookie banner differed between server and client HTML | 0 pages with #418 in the final crawl |
| `748da9b`, `9064826` | `/airo-assets/*` returned 404 in the built server, so the logo and generated cabin images were missing. Fix is scoped to uploads and the logo so manifest slots that redirect to third-party hosts stay unreachable | images load on all 61 routes, tests cover traversal and scoping |
| `310a53f` | Three buttons had no handler (charter operator inquiry, insurance quotes, speak with an advisor) and the Challenger 3500 gallery said "Photography coming soon" | now links into Private Office; copy states no licensed interior photo is on file |
| `8496523`, `5fc248c` | React error 419: lazy route chunks suspended during server render and shipped a spinner | 0 #419 in the final crawl; tests added |
| `50ba043` | Transaction room hydration mismatch on roughly 1 load in 6 (the room's creation time differs between server and client) | 12 of 12 clean loads |
| `22e229a` | Vite 6.4.5 critical dev-server advisory and four transitive advisories | `npm audit` reports 0 |
| `6f5dbd5` | `GET /api/auth/get-session` shared the 10-per-15-minute credential limit, so a signed-in visitor appeared signed out (HTTP 429) after about ten page views | 14 page loads while signed in all stay signed in; 30 session reads return 200; credential attempts still hit 429; tests run over real HTTP |
| `9e087ee` | Mission Studio ignored "Maximum passengers" if it was changed after cities were chosen (16 seats still ranked 7-seat jets first) | 16 seats now ranks G500, Falcon 8X, G600, G650ER in either input order; unit test added |
| `5576478`, `876f869`, `d465ddd` | Crawler and click-pass script added; verifier updated for the current search and seller form; crawler now writes results when only the click phase runs | n/a |

The PR body originally said 11 referenced images were missing from git. A recount shows one referenced file, `showroom-king-air-360-exterior-6261c954.png`, returns 404, and no crawled route requests it.

## 4. What I clicked

Click passes were run by `scripts/audit-navigation.mjs`.

- Earlier full pass (before the last fixes): 649 controls on 18 pages at desktop and 559 on mobile; no control navigated to a 404. Three navigations in that pass logged the since-fixed React error 418.
- Final pass on the 9 pages that had shown problems (home, client login, signup, ownership intelligence, charter network, seller, buyer, escrow, private office), on the build that includes the session fix: 332 controls on desktop, 287 on mobile. 214 and 162 navigations reached 22 distinct destinations each, none a 404. No navigation produced a page error.

Controls the crawler could not classify, and what I found when I probed them by hand:

| Control | Finding |
| --- | --- |
| Home map markers (New York, Miami, ...), "Media credits", "Privacy and legal inquiries" | The fixed cookie banner sits over them until a choice is made, so a mouse click times out (Playwright logged the interception). Keyboard activation of "Media credits" reached `/demo-credits`, and clicking a map marker after declining cookies changed the page. A first-time visitor can scroll past the banner or decline. Minor friction, not a dead end. |
| Private Office category tabs | Work: 20 services, 4 under Operations, 1 under Risk and protection. |
| Private Office service-name buttons | Selection toggles for the consultation form (source reading); no visible navigation, as expected. |
| Charter "Conservative / Moderate / Aggressive" | Only highlight the card. `activeScenario` is used for the highlight and nothing else, and the headline figures did not change when I switched (defect, section 6). |
| "Download charter analysis" | Calls `window.print()` (source reading); not observable headless. |
| Seller "Submit aircraft listing", buyer "Submit buyer registration", "Create Account" | No effect with empty forms because of native validation. Seller and buyer submissions with filled forms succeed in the verifier and return `ALT-L-` and `ALT-B-` references. I did not submit the sign-up form through the UI (sign-up was verified through the API). |
| Seller "Click to select photos" | Opens a file chooser; not exercised. |

## 5. Evidence-based scorecard (directive section 22)

Scale is readiness for a private demonstration. The "previous" column is the directive's provisional management estimate, which was never validated. Simple mean of my scores: 55 (previous mean about 75).

| Category | Previous | Now | What I observed | What caps it |
| --- | --- | --- | --- | --- |
| Business concept and strategy | 95 | 75 | The site presents one consistent lifecycle story from discovery to resale across the navigation and homepage | Strategy itself cannot be scored from software; this is presentation only |
| Revenue diversification | 94 | 55 | Charter revenue model computes, Private Office lists 20 services with a consultation form, escrow and market pages exist | No payments, no partner commitments, no validated revenue figures; the transaction room says provider roles are "neutral placeholders" |
| Competitive differentiation | 92 | 70 | Cabin passenger-scale tool with head clearance, Mission Studio route screening, ownership scenarios with source and confidence fields, consent-based transaction room | Differentiators exist but are demonstrated with synthetic data |
| Aviation intelligence and tools | 85 | 72 | Mission Studio returns ranked aircraft with working links (9 results, passenger fix verified); ownership calculator computes in record mode and illustrative mode; charter model responds to category and hours; compare pages load | G800 has no ownership profile (falls back to G500); charter scenario selector is inert; no upper bound on inputs (30,000,000 flight hours is accepted and shows a figure of $92,340.4M) |
| Luxury website design | 80 | 78 | I viewed the homepage, G700, PC-12 NGX and mobile G700 captures: consistent premium look, no overflow on any of 122 visits, concept renders labelled "not photography" | I viewed 5 captures, not all 122; Chromium only; cookie banner overlays the page bottom |
| Aircraft specifications and data | 78 | 60 | 26 aircraft in `showroom-data.ts` with audited-field counts, specs and cabin dimensions shown; CI imports aviation data into MySQL | The migrated database I ran has 0 rows in `aircraft`, `av_airframes`, `av_models` and `av_manufacturers`; the real `/api/aircraft` returns an empty list. The demo works only because the browser intercepts `/api` with synthetic data. I did not check any figure against OEM sources |
| Aircraft imagery and virtual tours | 70 | 55 | The three flagships have multi-zone concept tours: G800 4 areas, G700 3, PC-12 NGX 5, with floor plans and configuration tabs. Across the 26 showrooms, 12 have more than one area, 13 have one, and one page (HondaJet) did not show an area counter | All imagery is concept render or illustration, not photography; half the models have a single area; no 360; provenance of some uploaded cabin PNGs and of `hero/runway-sunset.jpg` and `library/*.jpg` is not documented in `MEDIA_ACQUISITION.md` (my grep found nothing); one referenced file returns 404 |
| Customer journeys and functionality | 75 | 55 | Journey A runs end to end in demo mode: Mission Studio, ranked results, showroom, compare, ownership calculator, save (persists after reload), inquiry acknowledged, transaction room walkthrough | Journey B stops at a local acknowledgement; Journey C is thin (section 6); nothing reaches a server in demo mode |
| Membership and charter alliance | 72 | 40 | Charter model, Partner Alliance page, Private Office services; "Altivelor One", "Reserve" and "Approved" appear on the homepage, Reserve also on Partner Alliance | No membership flow or page; signed-in My Altivelor has no membership content |
| Broker network and verification | 65 | 30 | Seller form with photo cap, buyer registration, mandates list. Verification and protected-introduction wording appears on 48 of 61 pages (Altivelor Approved framework on the homepage, "Altivelor will independently verify your identity, your authority to sell" on the seller page) | That wording describes a process that does not exist in software: no broker account, verification step, approval queue, inquiry inbox or protected-introduction record |
| Security and transaction readiness | 65 | 50 | Sign-up, sign-in, wrong password (401) and persistent sessions work against a real database; credential brute force is limited; admin routes answer 401, 403 or 404 without a key; `npm audit` is clean; CI includes a dashboard access test | A second limiter answered 429 after the third rapid sign-in, with a message that differs from the Express one (inferred to be Better Auth's own), and the server warned it "could not determine a client IP and is falling back to a single shared per-path bucket", so behind a proxy one visitor could lock out others unless forwarding is configured; email verification not tested; no secrets scan run; public `/airo-media.json` lists vendor URLs; logo served from a third-party host; transaction room keeps everything in the browser and holds no funds; no independent security test |
| Commercial validation | 55 | 25 | Nothing in running software validates partners, pricing or unit economics; transaction room roles are labelled placeholders | The directive forbids a high score for demonstration-only functionality |
| Private staging and launch readiness | 50 | 45 | `Dockerfile.staging`, `compose.private.yaml` and a staging smoke workflow exist, and the smoke run passed on this head; I ran the production server with database-backed sign-in locally | Nothing is deployed and there is no persistent URL; `compose.private.yaml` runs migrations only and no catalog import (from reading the file); no owner documented for any of the six tracks |

## 6. Journeys, as observed

Journey A (buyer), demo mode: works through to the transaction room walkthrough. Gaps: the inquiry does not hand off into the room (they are separate pages), nothing is server-side, and the showroom links to an ownership view that uses a G500 profile for the G800.

Journey B (seller or broker): the listing form returns a reference and then nothing happens. No account tie-in, no demonstration verification, no approval, no inquiry management, no protected introduction. Not demonstrable as a journey.

Journey C (owner): signed in, My Altivelor shows privacy preferences, an Aircraft portfolio section that says "No aircraft are linked to this account", and Saved missions ("No mission profiles are saved"). The signed-out page advertises Aircraft Portfolio, Fleet Analytics, Document Vault, Team Access and Active Mandates; when signed in, only the empty portfolio section exists. Fleet Analytics appears only in the page subtitle, and Document Vault, Team Access and Active Mandates do not appear at all. The ownership and charter calculators work, and Private Office services work as a request form. There is no availability management, membership evaluation or resale and upgrade path.

Defects seen in the calculators: the charter scenario cards only highlight (headline figures are identical for Conservative and Aggressive), and a typed value is appended to the existing number in the hours field, which is easy to trip over (typing "0" after 300 produced 3,000 hours and $0 net).

## 7. Ranked incomplete functionality, mapped to directive section 19

No owner or acceptance criteria are documented in the repo for any track (the only match for "owner" in `ROADMAP.md` and `AGENTS.md` is "Codex ownership: product improvements"), so the directive's requirement for a documented owner per track is unmet.

| Rank | Gap | Track |
| --- | --- | --- |
| 1 | No persistent private staging, and the catalog database is empty; the demo depends on synthetic data injected in the browser | 5 Infrastructure and security |
| 2 | Seller and broker journey ends at a local acknowledgement: no verification, approval, inquiry inbox or protected introduction | 3 Marketplace and verification |
| 3 | Buyer inquiry does not connect to a server-side transaction room; the room is a browser-only walkthrough | 3 Marketplace and verification |
| 4 | Imagery is concept-only; 13 of the 26 showrooms have a single cabin area; provenance of some uploaded images undocumented; one referenced file missing | 1 Luxury showroom |
| 5 | Owner dashboard has one empty section; four of the five it advertises do not exist; no membership flow for One, Reserve or Approved | 4 Membership and alliance |
| 6 | G800 has no ownership profile; charter scenario selector inert; no input bounds; ownership scenarios saved in the browser only | 2 Aviation intelligence |
| 7 | Auth hardening: proxy IP handling for the Better Auth limiter, email verification, secrets scan, vendor URLs in `airo-media.json`, third-party logo host | 5 Infrastructure and security |
| 8 | No evidence for partner qualification, unit economics or benchmarking | 6 Commercial validation |

## 8. Exact remaining work to reach 90+ for the private demo

Each item is worded so it can be checked in running software.

1. Founder decision and authorization to host a private staging environment (paid infrastructure and a URL are outside what I may do under directive section 24). Then deploy `Dockerfile.staging` behind the existing basic-auth gate, with a seeded aircraft catalog, and confirm sign-up, sign-in and 14 consecutive page loads stay signed in through the real proxy.
2. Configure client IP forwarding for Better Auth, confirm the sign-in limiter is per client rather than one shared bucket, and decide whether email verification is required.
3. Seller and broker journey on the server: create account, demonstration verification, listing with authorized imagery, approval, inquiry inbox, buyer reply, protected introduction record. Verify with an end-to-end test that crosses two accounts.
4. Connect the buyer inquiry to the server-side transaction room (the private-staging room exists behind `VITE_PRIVATE_VIEWING_STAGE`) so Journey A ends inside it.
5. Owner dashboard: either build Fleet Analytics, Document Vault, Team Access, Active Mandates, availability and membership benefits or remove what the signed-out page advertises. Add a minimal Altivelor One and Reserve page that matches the homepage wording.
6. Flagships: add a G800 ownership profile, document provenance for every image shown on the three flagship pages, and restore or remove the missing King Air 360 exterior. Photography or an explicit "concept" label on every cabin image.
7. Fix the charter scenario selector to drive the headline figures, add input bounds to both calculators, and replace append-on-type number inputs.
8. Assign a named owner and acceptance criteria to each of the six tracks.
9. Run the full crawl and the three-journey verifier against the staging URL, on desktop and mobile, and attach the captures.

After items 1 to 9 I would expect the demo categories (design, tools, journeys, staging, security) to reach roughly 85 to 90; I have not verified that estimate. Data, membership, broker verification and commercial validation need independent legal, financial, data-rights and partner work that no code change on this branch can supply.

## 9. Evidence and how to reproduce

Build and serve (demo mode, local throwaway database):

```
npm ci && VITE_ACADEMIC_DEMO=true npm run build
DB_HOST=127.0.0.1 DB_PORT=3399 DB_USER=audit DB_PASSWORD=<local> DB_NAME=audit \
  BETTER_AUTH_SECRET=$(openssl rand -hex 32) HOST=127.0.0.1 PORT=5173 NODE_ENV=production \
  node dist/server.bundle.mjs
BASE_URL=http://127.0.0.1:5173 AUDIT_DIR=/tmp/qa node scripts/audit-navigation.mjs
node scripts/verify-demo-journeys.mjs
```

Screenshots: `qa/evidence/launch-baseline/desktop` (1200 px wide, scaled from 1440) and `.../mobile` (390 px), 21 routes each, compressed JPEG, 5.7 MB total. They were captured before the session-limiter and Mission Studio passenger fixes; neither changes the layout of a captured route (Mission Studio itself is withheld). Every image in them is a file already tracked in this public repository (concept renders, cabin illustrations) except the logo, which the app loads from a third-party host and which therefore appears in the captures. I checked each requested image path against `git ls-files`; the screenshots add no new media files to the repo. Whether those tracked files and the logo are cleared for wider publication is a rights question I did not resolve.

Withheld from git (listed here instead): 23 routes whose pages also show images I could not tie to documented original concept renders: `/aircraft-exchange/9003`, `9004`, `9005`, `9006`, `9009`, `9010`, `9012`, `9014`, `9015`, `/aircraft-models`, `/mission-studio`, `/private-office`, `/virtual-showroom`, and the showroom pages for `challenger-3500`, `falcon-8x`, `g280`, `g500`, `g600`, `global-8000`, `hawker-900xp`, `king-air-360er`, `learjet-75-liberty`, `piper-m600`. A further 17 routes were left out only to keep the set small: `/aircraft-exchange/9002`, `9019`, `/aircraft-exchange/compare`, `/demo-credits`, `/exchange`, `/exchange/mandates`, and the showroom pages for `citation-cj4-gen2`, `citation-latitude`, `citation-xls-gen2`, `falcon-10x`, `g650er`, `hondajet-elite-ii`, `king-air-260`, `phenom-300e`, `tbm-960`, `tbm-980`, `vision-jet-sf50`.

### Appendix A: crawl result per route (head build, desktop and mobile)

All routes returned HTTP 200 on both viewports with no page error, broken image or overflow.

| Route | Heading | Desktop | Mobile | Images (desktop) |
| --- | --- | --- | --- | --- |
| `/` | Beyond ownership.Above expectation. | ok | ok | 8 |
| `/aircraft-exchange` | The Collection | ok | ok | 14 |
| `/virtual-showroom` | Walk through the world's finest aircraft cabins. | ok | ok | 55 |
| `/mission-studio` | Where does life take you? | ok | ok | 3 |
| `/ownership-intelligence` | Ownership Intelligence | ok | ok | 2 |
| `/exchange/seller` | List your aircraft | ok | ok | 3 |
| `/client-login` | Sign In | ok | ok | 2 |
| `/virtual-showroom/g800` | Gulfstream G800 | ok | ok | 8 |
| `/virtual-showroom/g700` | Gulfstream G700 | ok | ok | 6 |
| `/virtual-showroom/global-7500` | Bombardier Global 7500 | ok | ok | 11 |
| `/virtual-showroom/king-air-360` | Beechcraft King Air 360 | ok | ok | 7 |
| `/exchange` | Direct. Verified. Confidential. | ok | ok | 2 |
| `/my-altivelor` | My Altivelor | ok | ok | 2 |
| `/partner-alliance` | Ownership, extended beyond the aircraft. | ok | ok | 2 |
| `/private-office` | Your aviation family office | ok | ok | 3 |
| `/charter-network` | Your aircraft. Working for you. | ok | ok | 3 |
| `/market-intelligence` | The private aviation intelligence terminal | ok | ok | 2 |
| `/transaction-room` | Transaction room | ok | ok | 2 |
| `/aircraft-models` | Every model, one place. | ok | ok | 33 |
| `/escrow-settlement` | Settlement services for high-value aircraft tran | ok | ok | 2 |
| `/demo-credits` | Media credits | ok | ok | 2 |
| `/aircraft-exchange/9004` | Bombardier Challenger 3500 | ok | ok | 4 |
| `/virtual-showroom/challenger-3500` | Bombardier Challenger 3500 | ok | ok | 10 |
| `/aircraft-exchange/9001` | Pilatus PC-12 NGX | ok | ok | 4 |
| `/virtual-showroom/pc-12-ngx` | Pilatus PC-12 NGX | ok | ok | 9 |
| `/aircraft-exchange/9005` | Gulfstream G280 | ok | ok | 4 |
| `/virtual-showroom/g280` | Gulfstream G280 | ok | ok | 4 |
| `/aircraft-exchange/9002` | Embraer Phenom 300E | ok | ok | 4 |
| `/virtual-showroom/phenom-300e` | Embraer Phenom 300E | ok | ok | 4 |
| `/aircraft-exchange/9003` | Cessna Citation Latitude | ok | ok | 4 |
| `/virtual-showroom/citation-latitude` | Cessna Citation Latitude | ok | ok | 7 |
| `/aircraft-exchange/9006` | Gulfstream G500 | ok | ok | 4 |
| `/virtual-showroom/g500` | Gulfstream G500 | ok | ok | 4 |
| `/aircraft-exchange/9009` | Gulfstream G700 | ok | ok | 4 |
| `/aircraft-exchange/9010` | Gulfstream G800 | ok | ok | 4 |
| `/aircraft-exchange/9012` | Bombardier Global 8000 | ok | ok | 4 |
| `/virtual-showroom/global-8000` | Bombardier Global 8000 | ok | ok | 4 |
| `/aircraft-exchange/9014` | Dassault Falcon 10X | ok | ok | 4 |
| `/virtual-showroom/falcon-10x` | Dassault Falcon 10X | ok | ok | 7 |
| `/aircraft-exchange/9015` | Beechcraft King Air 360 | ok | ok | 4 |
| `/aircraft-exchange/9019` | Cirrus Vision Jet G2+ | ok | ok | 4 |
| `/virtual-showroom/vision-jet-sf50` | Cirrus Vision Jet G2+ | ok | ok | 8 |
| `/signup` | Create Account | ok | ok | 2 |
| `/virtual-showroom/compare` | Cabin Comparison | ok | ok | 2 |
| `/virtual-showroom/g650er` | Gulfstream G650ER | ok | ok | 7 |
| `/virtual-showroom/king-air-260` | Beechcraft King Air 260 | ok | ok | 4 |
| `/exchange/buyer` | Register as a qualified buyer | ok | ok | 2 |
| `/exchange/mandates` | Confidential acquisition mandates | ok | ok | 2 |
| `/virtual-showroom/g600` | Gulfstream G600 | ok | ok | 4 |
| `/virtual-showroom/falcon-8x` | Dassault Falcon 8X | ok | ok | 4 |
| `/virtual-showroom/king-air-360er` | Beechcraft King Air 360ER | ok | ok | 4 |
| `/virtual-showroom/tbm-960` | Daher TBM 960 | ok | ok | 7 |
| `/virtual-showroom/piper-m600` | Piper M600/SLS | ok | ok | 4 |
| `/virtual-showroom/hondajet-elite-ii` | Honda Aircraft HondaJet Elite II | ok | ok | 4 |
| `/virtual-showroom/citation-cj4-gen2` | Cessna Citation CJ4 Gen2 | ok | ok | 6 |
| `/virtual-showroom/citation-xls-gen2` | Cessna Citation XLS Gen2 | ok | ok | 7 |
| `/virtual-showroom/learjet-75-liberty` | Bombardier Learjet 75 Liberty | ok | ok | 4 |
| `/virtual-showroom/hawker-900xp` | Hawker 900XP | ok | ok | 4 |
| `/virtual-showroom/tbm-980` | Daher TBM 980 | ok | ok | 4 |
| `/aircraft-exchange/compare` | Aircraft Comparison | ok | ok | 2 |
| `/login` | Sign In | ok | ok | 2 |

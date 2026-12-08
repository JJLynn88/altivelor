# Operation 98 integration acceptance

Candidate review is in [PR #47](https://github.com/JJLynn88/altivelor/pull/47), based on integration head `606669a565b4156952dae9f6d4300e500e3ce51e`. The branch contains the validated heads of PRs #37–46. Acceptance below is engineering evidence. Independent visual, technical and commercial acceptance is pending, so numeric scores remain unassigned.

| # | Readiness category | Evidence and outstanding acceptance |
|---|---|---|
| 1 | Luxury design | Editorial homepage retained. Responsive visual review remains open. |
| 2 | Image availability | Chromium decoded all seven Global 7500 cabin views at 390, 834 and 1440 px. A failed thumbnail no longer prevents opening the full scene. |
| 3 | Media provenance | Flagship concept imagery remains labeled. Founder packages and approved usage records are required for licensed gallery publication. |
| 4 | Aircraft specifications | Existing OEM-backed catalog retained. Missing measurements remain unpublished. |
| 5 | Cabin continuity and dimensions | Four flagship gallery and plan interactions passed at three widths. Exact airframe geometry and layouts require source packages and visual acceptance. |
| 6 | Geography | Homepage Pacific arcs now split at the antimeridian. Three-width zoom, reset and London handoff checks passed. |
| 7 | Mission suitability | Existing airport and range screening retained. Dispatch feasibility remains outside the preliminary screen. |
| 8 | Aircraft comparison | Mission selection supports up to four aircraft. Private smoke exercises two alternatives. |
| 9 | Ownership economics | Ownership calculator receives dated mission utilization via the cabin tour. Verified commercial assumptions and account persistence remain open. |
| 10 | Marketplace discovery | Exchange and its filter, shortlist and comparison tracks are present in the candidate. Verified off-market access remains open. |
| 11 | Broker intake and media | Private draft submission requires rights consent and stores photos outside the public asset tree. Review access and durable media storage remain open. |
| 12 | Approved verification | Existing scoped approval status is retained. The reviewer evidence-request and approval journey remains open. |
| 13 | Attributed introductions | Existing broker attribution concepts retained. A complete attributed buyer-inquiry journey remains open. |
| 14 | Transaction security | Private room UI connects to authenticated room services. Focused tests cover assigned-role access and revocation. No live settlement. |
| 15 | Escrow, legal and insurance | Sandbox role handoffs require owner consent and assignment. Provider credential onboarding, counsel approval and live insurance remain open. |
| 16 | Altivelor One and Reserve | Existing member account, Reserve and Alliance surfaces retained. Ownership passport and durable maintenance records remain open. |
| 17 | THIRDHOME and partner workflow | Prospective partner sandbox records consent, source and withdrawal locally. Technical onboarding and agreed benefits remain open. |
| 18 | Accessibility and responsiveness | Focus and mobile overflow checks cover selected paths. Independent accessibility audit remains open. |
| 19 | Staging, reliability and recovery | Disposable authenticated stack and MySQL restore rehearsal are available. Persistent approved hosting, monitoring, isolation and incident drills are pending. |
| 20 | Commercial readiness | Admin snapshot has role-gated counts. Pilot outcomes, CAC, revenue, retention and partner performance have no validated commercial measurements. |

## Five highest-priority gaps

1. P0 · Stable authenticated staging needs founder-approved hosting, roster, encrypted backups and secret custody. Its disposable equivalent runs in private staging CI.
2. P0 · Flagship accuracy needs the matching photos, floor plans and attribution terms. Image recovery and three-width flagship checks are implemented.
3. P0 · Listing-to-inquiry needs authenticated reviewer decisions, controlled media access and attributable buyer handoff. Consent-based private photo intake is implemented.
4. P0 · Transaction coordination needs signed provider roles, approved agreements and review of durable audit and tenant isolation. The connected private room and sandbox consent gates are implemented.
5. P1 · Lifecycle and partner operations need account-backed passport data, authorized integrations and a pilot. The prospective THIRDHOME consent sandbox and membership entry points are implemented.

## Local private review

Use the repository's `compose.private.yaml` and the [private staging smoke workflow](../../../.github/workflows/private-review-smoke.yml) as the runnable reference. Use a dedicated synthetic database, a disposable password file outside Git, a unique review password for each synthetic role, and random secrets. Set `RELEASE_ID` to the exact candidate SHA, keep port 8480 on loopback, and run `docker compose -f compose.private.yaml up --build -d --wait gate`. Configure `STAGING_DOCUMENT_ENCRYPTION_KEY` with a random 32-byte hex value before using sandbox uploads. The outer gate requires a review login and private room operations also require an application account. Consult the workflow for request and role assertions.

## Integrated checks

- 629 local unit and service tests passed. The local authenticated smoke passed discovery, comparison, cabin exploration, ownership calculation and a viewing request through to the reviewer inbox. Owner and broker each uploaded a synthetic image privately and submitted a listing to the review inbox.
- The review decision and attributed buyer inquiry remain open. Scoped verification status is present.
- The private transaction room has authenticated UI and tested permission and referral isolation. The full cross-party browser journey remains open.
- Insurance and ownership service screens are available for review. Durable ownership lifecycle and live quotation processing remain open.
- THIRDHOME is recorded as a founder-confirmed prospective relationship. The consent and withdrawal sandbox passed focused tests. A partner-facing live integration remains open.
- The commercial dashboard has verified admin-read boundaries. Full user and partner administration remain open.
- The capture manifest records 96 screenshots across 32 pages and three widths. Follow-up captures verify the homepage overflow and the two unavailable header image fixes. The manifest identifies their source commit.

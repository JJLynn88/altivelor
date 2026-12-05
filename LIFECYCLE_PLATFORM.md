# Altivelor lifecycle platform — Directive 033

Related: #11 (commercial expansion), #10 (private staging), #3 (release gate). This is an implementation specification, not a claim of delivered functionality.

## Product architecture
Four customer experiences: Discover (showroom, mission, intelligence, access alternatives); Acquire (public/private exchange, mandates, private office); Own (passport, ownership, services, lifecycle); Professional (broker workspace, enterprise, data and deal rooms). Preserve existing routes and luxury design. Introduce progressive navigation and role-specific dashboards only after browser QA. No placeholder features advertised as live.

## Shared contracts
Extend existing MySQL/Drizzle entities after schema audit; do not duplicate existing catalog, passport, verification, listing or transaction tables. Separate model from serial-specific aircraft. Organizations, memberships, scoped roles, consent, entitlements, source evidence, audit events and disclosure policies must be shared. Enforce authorization server-side on every object and query; default deny. Separate private seller intent, buyer mandates, public listings and actual transactions. Use explicit lifecycle states, versioned records, revocation, retention and deletion policies. No real identity documents in fixtures or public repo. Financial services remain inactive.

## Delivery sequence
1. Finish existing staging, imagery, flagship showroom and mission work. Add saved mission profiles and shareable, expiring, revocable presentations with source and assumption labels. Acceptance: responsive workflow, no cross-account access, correct calculations.
2. Broker pilot: organization workspace, branding, team permissions, customer consent, saved comparisons, branded report and authorized inventory onboarding. Acceptance: two isolated test organizations; no cross-tenant data leaks; accessible desktop/mobile flows; report matches source data.
3. Private exchange: buyer mandate and confidential seller intent, explicit matching criteria, match explanations, seller approval before identity disclosure, signed introduction/commission agreements, expiry and audit. Acceptance: private records absent from public endpoints, authorization and revocation tests, no fabricated inventory.
4. Deal room: scoped invitations, document metadata and access history, milestones, inspection and title coordination; independent escrow handoff only. Acceptance: document authorization, audit, expiry and safe upload tests; no custody or wire functionality.
5. Passport and owner workspace: serial-specific provenance, maintenance dates, cost records, renewals, opt-in alerts and resale matching. Acceptance: source conflicts visible, owner transfer permissions, alert opt-out, no unsupported predictions.
6. Services and Access: provider verification, transparent referral disclosures, consented quote requests, charter/fractional/whole ownership comparison including capital, fees, depreciation and assumptions. Acceptance: no unsupported quotes or operational flight advice; no regulated activity.
7. Enterprise and Global: portfolio roles, budgets, approval workflows, qualified international advisers and export/sanctions review gates. Acceptance: organization isolation, audit and professional review.
8. Intelligence and API: licensed data and verified transaction observations, distinguish asking from closing prices, confidence and sample size, API entitlements and rate limits. Acceptance: no invented valuations, rights and privacy review.

## Commercial validation
Pilot targets (not forecasts): 10 broker interviews, 5 founding broker organizations, 50 authorized aircraft listings, 25 qualified mandates, first paid pilot and first completed protected introduction. Track activation, time to first presentation, repeat usage, mandate-to-match and match-to-close conversion, paid retention, gross margin, acquisition cost and referral disclosures. Validate subscription pricing and avoid double counting bundled revenue. Do not claim market traction without records.

## Engineering gates
Each phase gets an isolated PR, migration and rollback plan, unit/integration/authorization tests, browser evidence and updated CTO_PROGRESS.md. Existing staging work is P0; do not interrupt it. No unvalidated merges, public deployment, spending, DNS changes, unlicensed media, customer data exposure or regulated financial activation. 98+ ratings require evidence; missing data is not a passing result.

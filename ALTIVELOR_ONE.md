# Altivelor One — mandatory lifecycle integration

Related: #13, #11, PR #12. Product specification, not implemented functionality.

## Customer experience
Integrate One into existing client login and ownership navigation; preserve current routes and luxury design. After acquisition, invite the customer to activate a complimentary owner account with explicit consent. Dashboard: aircraft portfolio, saved missions, passport, service requests, operating budget, renewal calendar, concierge and upgrade/resale preferences. Support owner, authorized delegate and broker roles. Do not expose private aircraft or travel details publicly.

## First implementation slice
Audit existing auth, owner and aircraft schemas. Reuse existing entities. Implement authenticated member profile, saved missions, service-request lifecycle (draft/submitted/acknowledged/closed), notification preferences and user-entered reminders. Server-side authorization, organization isolation, consent audit, export/deletion and opt-out required. Empty states must be useful, not fabricated. No billing activation or unsolicited messages.

## Recurring engagement
Add opt-in monthly digest and event-driven reminders for documented inspections, insurance renewals, training and service dates. Match confidential buyer mandates only with owner consent and verified records. Valuation and upgrade recommendations must cite evidence and assumptions. Qualified providers fulfill fuel, hangar, crew, insurance, maintenance, connectivity and charter requests. Disclose referral economics. No invented savings, quotes or availability.

## Customization studio
Extend existing showroom with saved conceptual interior palettes, upholstery, veneer, carpet, lighting, paint and connectivity preferences. Clearly label conceptual renderings; never imply certified installation or exact aircraft configuration. Request proposals from qualified completion centers only after explicit consent. Keep original/authorized media provenance and model-specific geometry.

## Membership and measurement
Complimentary basic owner membership; optional Private and Enterprise entitlements behind inactive billing flags. Track monthly active owners, repeat service requests, retention, renewals, repeat acquisitions, gross margin and opt-outs. Validate prices with pilot customers.

## Release gates
Implement in isolated PRs after current staging and imagery P0. Test two isolated accounts, unauthorized access, consent revocation, reminder opt-out, service request state transitions, mobile/desktop navigation and end-to-end saved mission to owner dashboard flow. Provide actual browser captures and migration rollback plan. Do not mark complete until runtime implementation and evidence exist. No unauthorized spending, public deployment, regulated financial activation or unvalidated merges.

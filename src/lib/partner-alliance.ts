/**
 * Partner Alliance domain core (Directive 049 / Issue #26).
 *
 * Pure functions over an in-memory store so the same rules can back a server adapter later. Nothing here
 * contacts a partner. The prospective partner configuration supports sandbox rehearsal while onboarding is pending.
 * Rules enforced: server-style identity (callers pass the actor, never trust the payload), partner tenant
 * isolation, field-level consent minimisation, consent withdrawal that blocks further disclosure,
 * idempotent submission, an explicit state machine, audit events, export and deletion.
 */

export type PartnerCategory = 'hospitality' | 'residence-club' | 'fbo' | 'maintenance' | 'insurance' | 'finance';

export type ConsentField = 'name' | 'email' | 'phone' | 'aircraftModel' | 'tripDetails' | 'notes' | 'interest';

export interface Partner {
  id: string;
  name: string;
  category: PartnerCategory;
  summary: string;
  benefit: string;
  agreementStatus: 'demo-no-agreement' | 'prospective-onboarding';
  /** The only fields this partner may ever receive, even with consent. */
  allowedFields: ConsentField[];
  requiredFields: ConsentField[];
}

export const DEMO_PARTNERS: readonly Partner[] = [
  { id: 'demo-residence-club', name: 'Demo Residence Club', category: 'residence-club', summary: 'Fictional reciprocal-stay residence club used to rehearse the referral workflow.', benefit: 'Illustrative: introduction to a membership advisor', agreementStatus: 'demo-no-agreement', allowedFields: ['name', 'email', 'tripDetails', 'notes'], requiredFields: ['name', 'email'] },
  { id: 'demo-hospitality-group', name: 'Demo Hospitality Group', category: 'hospitality', summary: 'Fictional destination hospitality partner for airport-to-residence planning.', benefit: 'Illustrative: destination concierge introduction', agreementStatus: 'demo-no-agreement', allowedFields: ['name', 'email', 'phone', 'tripDetails'], requiredFields: ['name', 'email'] },
  { id: 'demo-fbo-network', name: 'Demo FBO Network', category: 'fbo', summary: 'Fictional ground-handling network used to rehearse destination-to-airport handoff.', benefit: 'Illustrative: handling and hangar enquiry', agreementStatus: 'demo-no-agreement', allowedFields: ['name', 'email', 'phone', 'aircraftModel', 'tripDetails'], requiredFields: ['name', 'email', 'aircraftModel'] },
  { id: 'demo-maintenance-provider', name: 'Demo Maintenance Provider', category: 'maintenance', summary: 'Fictional maintenance provider for service-request rehearsal.', benefit: 'Illustrative: inspection planning enquiry', agreementStatus: 'demo-no-agreement', allowedFields: ['name', 'email', 'aircraftModel', 'notes'], requiredFields: ['name', 'email', 'aircraftModel'] },
  { id: 'demo-insurance-broker', name: 'Demo Insurance Broker', category: 'insurance', summary: 'Fictional independent insurance broker; regulated services stay with the broker.', benefit: 'Illustrative: renewal review introduction', agreementStatus: 'demo-no-agreement', allowedFields: ['name', 'email', 'aircraftModel', 'notes'], requiredFields: ['name', 'email'] },
];

export const THIRDHOME_INTERESTS = ['Property exchange information', 'Travel planning information'] as const;

export const THIRDHOME_SANDBOX: Partner = {
  id: 'thirdhome-sandbox',
  name: 'THIRDHOME',
  category: 'residence-club',
  summary: 'Founder-confirmed prospective relationship. Agreements, onboarding and technical integration are pending.',
  benefit: 'Rehearse an introduction for property exchange or travel planning inquiries.',
  agreementStatus: 'prospective-onboarding',
  allowedFields: ['interest'],
  requiredFields: ['interest'],
};

export type ReferralSource = 'altivelor-one' | 'reserve' | 'partner-alliance';

export function referralSource(value: string | null): ReferralSource {
  if (value === 'altivelor-one' || value === 'reserve') return value;
  return 'partner-alliance';
}

export const CONSENT_FIELD_LABELS: Record<ConsentField, string> = {
  name: 'Name',
  email: 'Email address',
  phone: 'Phone number',
  aircraftModel: 'Aircraft model',
  tripDetails: 'Trip details',
  notes: 'Message to the partner',
  interest: 'Introduction interest',
};

export type ReferralState = 'draft' | 'submitted' | 'acknowledged' | 'fulfilled' | 'declined' | 'withdrawn';

export type Actor =
  | { role: 'owner'; ownerId: string }
  | { role: 'partner'; partnerId: string }
  | { role: 'admin' };

export interface AuditEvent {
  at: string;
  referralId: string;
  actor: string;
  from: ReferralState | null;
  to: ReferralState;
}

export interface Referral {
  id: string;
  ownerId: string;
  partnerId: string;
  state: ReferralState;
  source: ReferralSource;
  idempotencyKey: string;
  consentedFields: ConsentField[];
  /** Private to the owner's tenant; only consentedFields may be shown to the partner. */
  payload: Partial<Record<ConsentField, string>>;
  createdAt: string;
  updatedAt: string;
}

export interface AllianceStore {
  referrals: Referral[];
  audit: AuditEvent[];
}

export const createStore = (): AllianceStore => ({ referrals: [], audit: [] });

export class AllianceError extends Error {
  constructor(public code: 'unknown-partner' | 'invalid-interest' | 'consent-required' | 'forbidden' | 'invalid-transition' | 'not-found', message: string) {
    super(message);
  }
}

const TRANSITIONS: Record<ReferralState, { to: ReferralState; by: Actor['role'][] }[]> = {
  draft: [{ to: 'submitted', by: ['owner'] }, { to: 'withdrawn', by: ['owner'] }],
  submitted: [{ to: 'acknowledged', by: ['partner'] }, { to: 'declined', by: ['partner'] }, { to: 'withdrawn', by: ['owner'] }],
  acknowledged: [{ to: 'fulfilled', by: ['partner'] }, { to: 'declined', by: ['partner'] }, { to: 'withdrawn', by: ['owner'] }],
  fulfilled: [],
  declined: [],
  withdrawn: [],
};

const actorLabel = (actor: Actor) => (actor.role === 'owner' ? `owner:${actor.ownerId}` : actor.role === 'partner' ? `partner:${actor.partnerId}` : 'admin');
const findPartner = (partnerId: string) => partnerId === THIRDHOME_SANDBOX.id
  ? THIRDHOME_SANDBOX
  : DEMO_PARTNERS.find((partner) => partner.id === partnerId);

function record(store: AllianceStore, referral: Referral, actor: Actor, from: ReferralState | null, now: string) {
  store.audit.push({ at: now, referralId: referral.id, actor: actorLabel(actor), from, to: referral.state });
}

export interface SubmitInput {
  ownerId: string;
  partnerId: string;
  idempotencyKey: string;
  /** Values the owner entered. Anything not consented, or not allowed for the partner, is discarded. */
  values: Partial<Record<ConsentField, string>>;
  /** Fields the owner explicitly agreed to share. */
  consent: ConsentField[];
  source?: ReferralSource;
  now?: string;
}

/** Create and submit a referral. Repeating the same owner + idempotency key returns the original. */
export function submitReferral(store: AllianceStore, input: SubmitInput): Referral {
  const now = input.now ?? new Date().toISOString();
  const existing = store.referrals.find((r) => r.ownerId === input.ownerId && r.idempotencyKey === input.idempotencyKey);
  if (existing) return existing;

  const partner = findPartner(input.partnerId);
  if (!partner) throw new AllianceError('unknown-partner', 'Unknown partner.');

  const consented = [...new Set(input.consent)].filter((field) => partner.allowedFields.includes(field));
  const missing = partner.requiredFields.filter((field) => !consented.includes(field) || !input.values[field]?.trim());
  if (missing.length) throw new AllianceError('consent-required', `Consent and a value are required for: ${missing.join(', ')}.`);

  if (partner.id === THIRDHOME_SANDBOX.id && !THIRDHOME_INTERESTS.some(interest => interest === input.values.interest)) {
    throw new AllianceError('invalid-interest', 'Choose a listed introduction interest.');
  }

  const payload: Referral['payload'] = {};
  for (const field of consented) {
    const value = input.values[field]?.trim();
    if (value) payload[field] = value;
  }

  const referral: Referral = {
    id: `ref-${crypto.randomUUID()}`,
    ownerId: input.ownerId,
    partnerId: partner.id,
    state: 'submitted',
    source: input.source ?? 'partner-alliance',
    idempotencyKey: input.idempotencyKey,
    consentedFields: consented,
    payload,
    createdAt: now,
    updatedAt: now,
  };
  store.referrals.push(referral);
  record(store, referral, { role: 'owner', ownerId: input.ownerId }, null, now);
  return referral;
}

/** Move a referral along the state machine, enforcing who may perform each step. */
export function transitionReferral(store: AllianceStore, referralId: string, actor: Actor, to: ReferralState, now = new Date().toISOString()): Referral {
  const referral = store.referrals.find((r) => r.id === referralId);
  if (!referral) throw new AllianceError('not-found', 'Referral not found.');

  const owns = actor.role === 'owner' && actor.ownerId === referral.ownerId;
  const serves = actor.role === 'partner' && actor.partnerId === referral.partnerId;
  if (!owns && !serves && actor.role !== 'admin') throw new AllianceError('forbidden', 'Not permitted to act on this referral.');

  const step = TRANSITIONS[referral.state].find((candidate) => candidate.to === to && candidate.by.includes(actor.role));
  if (!step) throw new AllianceError('invalid-transition', `Cannot move ${referral.state} to ${to} as ${actor.role}.`);

  const from = referral.state;
  referral.state = to;
  referral.updatedAt = now;
  // Withdrawal revokes consent: the payload is erased so nothing further can be disclosed.
  if (to === 'withdrawn') {
    referral.payload = {};
    referral.consentedFields = [];
  }
  record(store, referral, actor, from, now);
  return referral;
}

export interface PartnerReferralView {
  id: string;
  source: ReferralSource;
  state: ReferralState;
  fields: Partial<Record<ConsentField, string>>;
  updatedAt: string;
}

/** What a partner may see: only its own referrals, only consented fields, nothing once withdrawn. */
export function partnerView(store: AllianceStore, partnerId: string): PartnerReferralView[] {
  const partner = findPartner(partnerId);
  return store.referrals
    .filter((r) => r.partnerId === partnerId)
    .map((r) => ({
      id: r.id,
      source: r.source,
      state: r.state,
      updatedAt: r.updatedAt,
      fields: r.state === 'withdrawn'
        ? {}
        : Object.fromEntries(Object.entries(r.payload).filter(([field]) => r.consentedFields.includes(field as ConsentField) && partner?.allowedFields.includes(field as ConsentField))),
    }));
}

export const ownerView = (store: AllianceStore, ownerId: string): Referral[] => store.referrals.filter((r) => r.ownerId === ownerId);

/** Portable copy of everything held about an owner, including the audit trail. */
export function exportOwnerData(store: AllianceStore, ownerId: string) {
  const referrals = ownerView(store, ownerId);
  const ids = new Set(referrals.map((r) => r.id));
  return { ownerId, exportedAt: new Date().toISOString(), referrals, audit: store.audit.filter((event) => ids.has(event.referralId)) };
}

/** Erase an owner's referrals. Audit events are kept without the payload or identity of the owner. */
export function deleteOwnerData(store: AllianceStore, ownerId: string): number {
  const ids = new Set(store.referrals.filter((r) => r.ownerId === ownerId).map((r) => r.id));
  store.referrals = store.referrals.filter((r) => !ids.has(r.id));
  store.audit = store.audit.map((event) => (ids.has(event.referralId) ? { ...event, actor: event.actor.startsWith('owner:') ? 'owner:deleted' : event.actor } : event));
  return ids.size;
}

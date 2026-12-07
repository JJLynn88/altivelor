import { describe, expect, it } from 'vitest';
import {
  AllianceError, THIRDHOME_SANDBOX, createStore, deleteOwnerData, exportOwnerData, ownerView, partnerView,
  referralSource, submitReferral, transitionReferral,
} from '../partner-alliance';

const base = {
  ownerId: 'owner-a',
  partnerId: 'demo-residence-club',
  idempotencyKey: 'key-1',
  values: { name: 'Avery Demo', email: 'avery@example.com', phone: '555-0100', notes: 'Interested in a stay' },
  consent: ['name', 'email', 'notes'] as const,
};
const submit = (store = createStore(), overrides = {}) => ({ store, referral: submitReferral(store, { ...base, consent: [...base.consent], ...overrides }) });

describe('partner alliance consent and minimisation', () => {
  it('discards values the owner did not consent to share', () => {
    const { referral } = submit();
    expect(Object.keys(referral.payload).sort()).toEqual(['email', 'name', 'notes']);
    expect(referral.payload.phone).toBeUndefined();
  });

  it('never discloses fields outside the partner allow-list, even if consented', () => {
    const { referral } = submit(createStore(), { consent: ['name', 'email', 'phone'] });
    expect(referral.consentedFields).not.toContain('phone');
    expect(referral.payload.phone).toBeUndefined();
  });

  it('requires consent and a value for required fields', () => {
    expect(() => submit(createStore(), { consent: ['name'] })).toThrowError(AllianceError);
    expect(() => submit(createStore(), { values: { name: 'A' } })).toThrowError(/email/);
    expect(() => submit(createStore(), { partnerId: 'real-company' })).toThrowError(/Unknown partner/);
  });
});

describe('idempotency and isolation', () => {
  it('returns the original referral for a repeated idempotency key', () => {
    const { store, referral } = submit();
    const again = submitReferral(store, { ...base, consent: [...base.consent] });
    expect(again.id).toBe(referral.id);
    expect(store.referrals).toHaveLength(1);
  });

  it('lets a partner see only its own referrals', () => {
    const { store } = submit();
    submitReferral(store, { ...base, consent: [...base.consent], partnerId: 'demo-insurance-broker', idempotencyKey: 'key-2' });
    expect(partnerView(store, 'demo-residence-club')).toHaveLength(1);
    expect(partnerView(store, 'demo-fbo-network')).toHaveLength(0);
  });

  it('blocks other owners and other partners from acting on a referral', () => {
    const { store, referral } = submit();
    expect(() => transitionReferral(store, referral.id, { role: 'owner', ownerId: 'owner-b' }, 'withdrawn')).toThrowError(/Not permitted/);
    expect(() => transitionReferral(store, referral.id, { role: 'partner', partnerId: 'demo-fbo-network' }, 'acknowledged')).toThrowError(/Not permitted/);
  });
});

describe('state machine and withdrawal', () => {
  it('follows submitted → acknowledged → fulfilled and rejects skips and wrong actors', () => {
    const { store, referral } = submit();
    const partner = { role: 'partner', partnerId: 'demo-residence-club' } as const;
    expect(() => transitionReferral(store, referral.id, partner, 'fulfilled')).toThrowError(/Cannot move/);
    expect(() => transitionReferral(store, referral.id, { role: 'owner', ownerId: 'owner-a' }, 'acknowledged')).toThrowError(/Cannot move/);
    transitionReferral(store, referral.id, partner, 'acknowledged');
    expect(transitionReferral(store, referral.id, partner, 'fulfilled').state).toBe('fulfilled');
    expect(() => transitionReferral(store, referral.id, { role: 'owner', ownerId: 'owner-a' }, 'withdrawn')).toThrowError(/Cannot move/);
    expect(store.audit.map((e) => e.to)).toEqual(['submitted', 'acknowledged', 'fulfilled']);
  });

  it('erases disclosed data on withdrawal and blocks further progress', () => {
    const { store, referral } = submit();
    transitionReferral(store, referral.id, { role: 'owner', ownerId: 'owner-a' }, 'withdrawn');
    expect(partnerView(store, 'demo-residence-club')[0].fields).toEqual({});
    expect(ownerView(store, 'owner-a')[0].payload).toEqual({});
    expect(() => transitionReferral(store, referral.id, { role: 'partner', partnerId: 'demo-residence-club' }, 'acknowledged')).toThrowError(/Cannot move/);
  });
});

describe('export and deletion', () => {
  it('exports only the requesting owner’s records and audit trail', () => {
    const { store } = submit();
    submitReferral(store, { ...base, consent: [...base.consent], ownerId: 'owner-b', idempotencyKey: 'key-1' });
    const data = exportOwnerData(store, 'owner-a');
    expect(data.referrals).toHaveLength(1);
    expect(data.audit).toHaveLength(1);
  });

  it('deletes an owner’s referrals and anonymises their audit actor', () => {
    const { store } = submit();
    expect(deleteOwnerData(store, 'owner-a')).toBe(1);
    expect(store.referrals).toHaveLength(0);
    expect(store.audit[0].actor).toBe('owner:deleted');
    expect(JSON.stringify(store)).not.toContain('avery@example.com');
  });
});

describe('stored data hygiene', () => {
  it('does not retain values the owner declined to share anywhere in the store', () => {
    const { store } = submit();
    expect(JSON.stringify(store)).not.toContain('555-0100');
  });
});

describe('THIRDHOME prospective partner sandbox', () => {
  const sample = {
    ...base,
    partnerId: THIRDHOME_SANDBOX.id,
    source: referralSource('altivelor-one'),
    values: { interest: 'Property exchange information', email: 'demo@example.invalid' },
    consent: ['interest', 'email'] as const,
  };

  it('requires affirmative consent and an enumerated interest', () => {
    expect(() => submitReferral(createStore(), { ...sample, consent: [] })).toThrowError(/Consent/);
    expect(() => submitReferral(createStore(), {
      ...sample, consent: [...sample.consent], values: { interest: 'A private property address' },
    })).toThrowError(/listed introduction interest/);
  });

  it('preserves attribution and shares only the selected synthetic interest', () => {
    const store = createStore();
    const referral = submitReferral(store, { ...sample, consent: [...sample.consent] });
    expect(partnerView(store, THIRDHOME_SANDBOX.id)).toMatchObject([
      { source: 'altivelor-one', fields: { interest: 'Property exchange information' } },
    ]);
    expect(JSON.stringify(store)).not.toContain(sample.values.email);
    expect(partnerView(store, 'demo-residence-club')).toHaveLength(0);
    transitionReferral(store, referral.id, { role: 'owner', ownerId: sample.ownerId }, 'withdrawn');
    expect(partnerView(store, THIRDHOME_SANDBOX.id)).toMatchObject([{ state: 'withdrawn', fields: {} }]);
    expect(referralSource('spoofed-campaign')).toBe('partner-alliance');
  });

  it('does not expose an earlier owner’s audit entries after deletion and reinsertion', () => {
    const { store, referral } = submit();
    deleteOwnerData(store, base.ownerId);
    const next = submitReferral(store, { ...sample, ownerId: 'owner-b', consent: [...sample.consent] });
    expect(next.id).not.toBe(referral.id);
    expect(exportOwnerData(store, 'owner-b').audit).toHaveLength(1);
  });
});

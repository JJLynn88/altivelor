import { describe, expect, it } from 'vitest';
import {
  checkIssuance,
  grantStatus,
  publicVerificationStatus,
  signCredential,
  verifyCredential,
  type VerificationGrant,
} from './verification-credentials.js';

const now = new Date('2026-12-05T12:00:00Z');
const day = 86_400_000;

function grant(overrides: Partial<VerificationGrant> = {}): VerificationGrant {
  return {
    dimension: 'authority',
    scope: 'listing-representation',
    criteriaVersion: '2026.1',
    issuedAt: new Date(now.getTime() - day),
    expiresAt: new Date(now.getTime() + day),
    revokedAt: null,
    reviewerId: 'reviewer-1',
    ...overrides,
  };
}

describe('verification grant status', () => {
  it('is active inside its window and expires immediately at the boundary', () => {
    expect(grantStatus(grant(), now)).toBe('active');
    expect(grantStatus(grant({ expiresAt: now }), now)).toBe('expired');
  });

  it('reflects revocation immediately and ahead of expiry', () => {
    expect(grantStatus(grant({ revokedAt: now }), now)).toBe('revoked');
    expect(grantStatus(grant({ revokedAt: now, expiresAt: new Date(now.getTime() - day) }), now)).toBe('revoked');
  });
});

describe('public verification projection', () => {
  it('never exposes funds verification, reviewer identity or evidence', () => {
    const projection = publicVerificationStatus([
      grant({ dimension: 'funds_verified' }),
      grant({ dimension: 'aircraft_identity' }),
    ], now);
    expect(projection.map((entry) => entry.dimension)).toEqual(['aircraft_identity']);
    expect(JSON.stringify(projection)).not.toContain('reviewer-1');
    expect(Object.keys(projection[0]).sort()).toEqual(
      ['criteriaVersion', 'dimension', 'expiresAt', 'issuedAt', 'scope', 'status'],
    );
  });

  it('reports expired and revoked entries instead of omitting them', () => {
    const statuses = publicVerificationStatus([
      grant({ expiresAt: new Date(now.getTime() - 1) }),
      grant({ dimension: 'identity', revokedAt: new Date(now.getTime() - 1) }),
    ], now).map((entry) => entry.status);
    expect(statuses).toEqual(['expired', 'revoked']);
  });
});

describe('issuance controls', () => {
  const base = {
    reviewerId: 'reviewer-1',
    reviewerRoles: ['verification_reviewer'],
    applicantId: 'broker-9',
    evidenceReferences: ['evidence://case-1'],
  };

  it('allows an independent, authorised reviewer with evidence', () => {
    expect(checkIssuance(base)).toEqual({ ok: true });
  });

  it.each([
    ['unauthorised issuer', { reviewerRoles: ['broker'] }],
    ['self-approval', { applicantId: 'reviewer-1' }],
    ['missing evidence', { evidenceReferences: [] }],
    ['pay-to-pass', { paymentLinked: true }],
  ])('rejects %s', (_label, changes) => {
    expect(checkIssuance({ ...base, ...changes }).ok).toBe(false);
  });
});

describe('signed credentials', () => {
  const secret = 'test-only-secret';
  const payload = { subject: 'cred_abc123', issuedAt: now.getTime(), expiresAt: now.getTime() + day };

  it('verifies an untouched credential', () => {
    expect(verifyCredential(signCredential(payload, secret), secret, now)).toEqual({ valid: true, payload });
  });

  it('detects tampered payloads and wrong secrets', () => {
    const [, signature] = signCredential(payload, secret).split('.');
    const forged = Buffer.from(JSON.stringify({ ...payload, subject: 'cred_other' })).toString('base64url');
    expect(verifyCredential(`${forged}.${signature}`, secret, now)).toEqual({ valid: false, reason: 'tampered' });
    expect(verifyCredential(signCredential(payload, secret), 'other-secret', now)).toEqual({ valid: false, reason: 'tampered' });
  });

  it('rejects expired and malformed tokens', () => {
    const later = new Date(now.getTime() + 2 * day);
    expect(verifyCredential(signCredential(payload, secret), secret, later)).toEqual({ valid: false, reason: 'expired' });
    expect(verifyCredential('not-a-token', secret, now)).toEqual({ valid: false, reason: 'malformed' });
  });
});

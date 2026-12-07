import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const VERIFICATION_DIMENSIONS = [
  'identity',
  'authority',
  'aircraft_identity',
  'records_reviewed',
  'funds_verified',
] as const;
export type VerificationDimension = typeof VERIFICATION_DIMENSIONS[number];

// Funds evidence is only ever disclosed inside a transaction, never on a public status page.
const PUBLIC_DIMENSIONS: ReadonlySet<VerificationDimension> = new Set([
  'identity', 'authority', 'aircraft_identity', 'records_reviewed',
]);

export interface VerificationGrant {
  dimension: VerificationDimension;
  scope: string;
  criteriaVersion: string;
  issuedAt: Date;
  expiresAt: Date;
  revokedAt: Date | null;
  reviewerId: string;
}

export type GrantStatus = 'active' | 'expired' | 'revoked';

export function grantStatus(grant: VerificationGrant, now: Date): GrantStatus {
  if (grant.revokedAt && grant.revokedAt.getTime() <= now.getTime()) return 'revoked';
  if (grant.expiresAt.getTime() <= now.getTime()) return 'expired';
  return 'active';
}

export interface PublicVerificationEntry {
  dimension: VerificationDimension;
  status: GrantStatus;
  scope: string;
  criteriaVersion: string;
  issuedAt: string;
  expiresAt: string;
}

/** Whitelist projection: no reviewer, evidence, serial, identity or funds data. */
export function publicVerificationStatus(
  grants: readonly VerificationGrant[],
  now: Date,
): PublicVerificationEntry[] {
  return grants
    .filter((grant) => PUBLIC_DIMENSIONS.has(grant.dimension) && grant.issuedAt.getTime() <= now.getTime())
    .map((grant) => ({
      dimension: grant.dimension,
      status: grantStatus(grant, now),
      scope: grant.scope,
      criteriaVersion: grant.criteriaVersion,
      issuedAt: grant.issuedAt.toISOString(),
      expiresAt: grant.expiresAt.toISOString(),
    }));
}

export interface IssuanceRequest {
  reviewerId: string;
  reviewerRoles: readonly string[];
  applicantId: string;
  evidenceReferences: readonly string[];
  paymentLinked?: boolean;
}

export type IssuanceCheck = { ok: true } | { ok: false; reason: string };

export function checkIssuance(request: IssuanceRequest): IssuanceCheck {
  if (!request.reviewerRoles.includes('verification_reviewer')) {
    return { ok: false, reason: 'Reviewer is not authorised to issue verification.' };
  }
  if (request.reviewerId === request.applicantId) {
    return { ok: false, reason: 'Reviewers cannot approve their own application.' };
  }
  if (request.evidenceReferences.length === 0) {
    return { ok: false, reason: 'Verification requires at least one evidence reference.' };
  }
  if (request.paymentLinked) {
    return { ok: false, reason: 'Approval decisions must be independent of commercial fees.' };
  }
  return { ok: true };
}

// Approval needs both facts, from one criteria version; any lapse removes it at once.
const LISTING_APPROVAL_DIMENSIONS = ['authority', 'aircraft_identity'] as const;

export interface ListingApproval {
  approved: boolean;
  criteriaVersion: string | null;
  missing: VerificationDimension[];
}

/** Eligibility for the voluntary Approved mark; it is not title, inspection or airworthiness assurance. */
export function evaluateListingApproval(
  grants: readonly VerificationGrant[],
  now: Date,
): ListingApproval {
  const active = grants.filter((grant) => grant.issuedAt.getTime() <= now.getTime() && grantStatus(grant, now) === 'active');
  const versions = [...new Set(active.map((grant) => grant.criteriaVersion))].sort().reverse();

  for (const version of versions) {
    const covered = new Set(
      active.filter((grant) => grant.criteriaVersion === version).map((grant) => grant.dimension),
    );
    if (LISTING_APPROVAL_DIMENSIONS.every((dimension) => covered.has(dimension))) {
      return { approved: true, criteriaVersion: version, missing: [] };
    }
  }

  const covered = new Set(active.map((grant) => grant.dimension));
  return {
    approved: false,
    criteriaVersion: null,
    missing: LISTING_APPROVAL_DIMENSIONS.filter((dimension) => !covered.has(dimension)),
  };
}

const b64url = (value: Buffer | string) => Buffer.from(value).toString('base64url');

export function newPublicVerificationId(prefix: 'lst' | 'slr' | 'brk' | 'byr' | 'prt'): string {
  return `${prefix}_${randomBytes(12).toString('hex')}`;
}

export interface CredentialPayload {
  /** Opaque public identifier; never a serial number, registration or person. */
  subject: string;
  issuedAt: number;
  expiresAt: number;
}

export function signCredential(payload: CredentialPayload, secret: string): string {
  const body = b64url(JSON.stringify(payload));
  const signature = createHmac('sha256', secret).update(body).digest();
  return `${body}.${b64url(signature)}`;
}

export type CredentialCheck =
  | { valid: true; payload: CredentialPayload }
  | { valid: false; reason: 'malformed' | 'tampered' | 'expired' };

/** Signature and expiry only; revocation is resolved by a live status lookup. */
export function verifyCredential(token: string, secret: string, now: Date): CredentialCheck {
  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return { valid: false, reason: 'malformed' };

  const expected = createHmac('sha256', secret).update(parts[0]).digest();
  const provided = Buffer.from(parts[1], 'base64url');
  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
    return { valid: false, reason: 'tampered' };
  }

  let payload: CredentialPayload;
  try {
    payload = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')) as CredentialPayload;
  } catch {
    return { valid: false, reason: 'malformed' };
  }
  if (typeof payload.subject !== 'string' || typeof payload.expiresAt !== 'number') {
    return { valid: false, reason: 'malformed' };
  }
  if (payload.expiresAt <= now.getTime()) return { valid: false, reason: 'expired' };
  return { valid: true, payload };
}

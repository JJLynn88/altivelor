import { randomUUID } from 'node:crypto';
import type { Request, Response } from 'express';
import { eq } from 'drizzle-orm';
import { db } from '../../../../db/client.js';
import { aviationAuditLogs, exchangeBuyers, exchangeListings, exchangeSellers, verificationGrants } from '../../../../db/schema.js';
import { getAuthenticatedReviewer } from '../../../../lib/reviewer-session.js';
import {
  checkIssuance,
  evaluateListingApproval,
  type VerificationDimension,
} from '../../../../lib/verification-credentials.js';

const SUBJECT_ID = /^(lst|slr|byr)_[0-9a-f]{24}$/;
const CRITERIA_VERSION = '2026.1';
const MAX_VALID_DAYS = 365;
const DAY_MS = 86_400_000;

type SubjectType = 'listing' | 'seller' | 'buyer';
interface ResolvedSubject {
  type: SubjectType;
  applicantEmail: string;
  dimensions: readonly VerificationDimension[];
}

// funds_verified is deliberately issuable by no one here until a qualified provider is contracted.
async function resolveSubject(subject: string): Promise<ResolvedSubject | null> {
  if (subject.startsWith('lst_')) {
    const [row] = await db
      .select({ status: exchangeListings.status, email: exchangeSellers.email })
      .from(exchangeListings)
      .innerJoin(exchangeSellers, eq(exchangeListings.sellerId, exchangeSellers.id))
      .where(eq(exchangeListings.publicVerificationId, subject))
      .limit(1);
    return row?.status === 'pending_review'
      ? { type: 'listing', applicantEmail: row.email, dimensions: ['authority', 'aircraft_identity', 'records_reviewed'] }
      : null;
  }
  if (subject.startsWith('slr_')) {
    const [row] = await db.select({ email: exchangeSellers.email }).from(exchangeSellers)
      .where(eq(exchangeSellers.publicVerificationId, subject)).limit(1);
    return row ? { type: 'seller', applicantEmail: row.email, dimensions: ['identity', 'authority'] } : null;
  }
  const [row] = await db.select({ email: exchangeBuyers.email }).from(exchangeBuyers)
    .where(eq(exchangeBuyers.publicVerificationId, subject)).limit(1);
  return row ? { type: 'buyer', applicantEmail: row.email, dimensions: ['identity'] } : null;
}

export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    const reviewer = await getAuthenticatedReviewer(req);
    if (!reviewer) {
      res.status(403).json({ error: 'Reviewer access required.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const subject = typeof body.subjectPublicId === 'string' ? body.subjectPublicId : '';
    const dimension = body.dimension as VerificationDimension;
    const scope = typeof body.scope === 'string' ? body.scope.trim().slice(0, 120) : '';
    const evidence = typeof body.evidenceReference === 'string' ? body.evidenceReference.trim().slice(0, 500) : '';
    const validDays = body.validDays === undefined ? 180 : Number(body.validDays);

    if (!SUBJECT_ID.test(subject) || !scope
      || !Number.isInteger(validDays) || validDays < 1 || validDays > MAX_VALID_DAYS) {
      res.status(400).json({ error: 'Invalid verification request.' });
      return;
    }

    const resolved = await resolveSubject(subject);
    if (!resolved) {
      res.status(404).json({ error: 'No eligible subject for this identifier.' });
      return;
    }
    if (!resolved.dimensions.includes(dimension)) {
      res.status(400).json({ error: 'Invalid verification request.' });
      return;
    }

    // paymentLinked is never accepted from the client: fee data cannot influence a decision.
    const issuance = checkIssuance({
      reviewerId: reviewer.email,
      reviewerRoles: reviewer.roles,
      applicantId: resolved.applicantEmail.toLowerCase(),
      evidenceReferences: evidence ? [evidence] : [],
    });
    if (!issuance.ok) {
      res.status(403).json({ error: issuance.reason });
      return;
    }

    const issuedAt = new Date();
    const expiresAt = new Date(issuedAt.getTime() + validDays * DAY_MS);

    await db.transaction(async (tx) => {
      await tx.insert(verificationGrants).values({
        subjectPublicId: subject,
        subjectType: resolved.type,
        dimension,
        scope,
        criteriaVersion: CRITERIA_VERSION,
        reviewerId: reviewer.id,
        evidenceReference: evidence,
        issuedAt,
        expiresAt,
      });
      await tx.insert(aviationAuditLogs).values({
        actorUserId: reviewer.id,
        actorType: 'user',
        action: 'verification.grant.issued',
        entityType: 'verification_subject',
        entityId: subject,
        correlationId: randomUUID(),
        summary: `${dimension} granted under ${CRITERIA_VERSION}`,
      });
    });

    if (resolved.type !== 'listing') {
      res.status(201).json({ ok: true });
      return;
    }

    const grants = await db
      .select()
      .from(verificationGrants)
      .where(eq(verificationGrants.subjectPublicId, subject));
    const approval = evaluateListingApproval(grants, new Date());

    res.status(201).json({ ok: true, approved: approval.approved, missing: approval.missing });
  } catch {
    res.status(500).json({ error: 'Verification could not be recorded.' });
  }
}

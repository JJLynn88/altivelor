import { randomUUID } from 'node:crypto';
import type { Request, Response } from 'express';
import { and, eq, isNull } from 'drizzle-orm';
import { db } from '../../../../../db/client.js';
import { aviationAuditLogs, verificationGrants } from '../../../../../db/schema.js';
import { getAuthenticatedReviewer } from '../../../../../lib/reviewer-session.js';

export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    const reviewer = await getAuthenticatedReviewer(req);
    if (!reviewer) {
      res.status(403).json({ error: 'Reviewer access required.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const grantId = Number(body.grantId);
    const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 500) : '';
    if (!Number.isSafeInteger(grantId) || grantId <= 0 || reason.length < 10) {
      res.status(400).json({ error: 'A grant and a reason of at least 10 characters are required.' });
      return;
    }

    const revoked = await db.transaction(async (tx) => {
      const [grant] = await tx
        .select({ subjectPublicId: verificationGrants.subjectPublicId, dimension: verificationGrants.dimension })
        .from(verificationGrants)
        .where(and(eq(verificationGrants.id, grantId), isNull(verificationGrants.revokedAt)))
        .limit(1);
      if (!grant) return false;

      await tx.update(verificationGrants)
        .set({ revokedAt: new Date(), revocationReason: reason })
        .where(and(eq(verificationGrants.id, grantId), isNull(verificationGrants.revokedAt)));
      await tx.insert(aviationAuditLogs).values({
        actorUserId: reviewer.id,
        actorType: 'user',
        action: 'verification.grant.revoked',
        entityType: 'verification_subject',
        entityId: grant.subjectPublicId,
        correlationId: randomUUID(),
        summary: `${grant.dimension} revoked`,
      });
      return true;
    });

    if (!revoked) {
      res.status(404).json({ error: 'No active grant with that identifier.' });
      return;
    }
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Revocation could not be recorded.' });
  }
}

import type { Request, Response } from 'express';
import { eq } from 'drizzle-orm';
import { db } from '../../../../db/client.js';
import { verificationGrants } from '../../../../db/schema.js';
import { publicVerificationStatus } from '../../../../lib/verification-credentials.js';

const PUBLIC_ID = /^[A-Za-z0-9_-]{8,40}$/;

export default async function handler(req: Request, res: Response): Promise<void> {
  const subject = typeof req.params.subjectId === 'string' ? req.params.subjectId : '';
  if (!PUBLIC_ID.test(subject)) {
    res.status(400).json({ error: 'Invalid verification identifier.' });
    return;
  }

  try {
    const rows = await db
      .select({
        dimension: verificationGrants.dimension,
        scope: verificationGrants.scope,
        criteriaVersion: verificationGrants.criteriaVersion,
        issuedAt: verificationGrants.issuedAt,
        expiresAt: verificationGrants.expiresAt,
        revokedAt: verificationGrants.revokedAt,
      })
      .from(verificationGrants)
      .where(eq(verificationGrants.subjectPublicId, subject));

    // Unknown subjects look identical to subjects with no grants.
    const entries = publicVerificationStatus(
      rows.map((row) => ({ ...row, reviewerId: '' })),
      new Date(),
    );

    // Status must reflect revocation immediately, so it is never cached.
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      subject,
      verifications: entries,
      disclaimer: 'Voluntary Altivelor verification. Not a regulatory certification or a guarantee of airworthiness, title or condition.',
    });
  } catch {
    res.status(503).json({ error: 'Verification status is temporarily unavailable.' });
  }
}

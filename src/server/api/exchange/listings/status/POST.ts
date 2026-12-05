import type { Request, Response } from 'express';
import { and, eq } from 'drizzle-orm';
import { db } from '../../../../db/client.js';
import { exchangeListings, exchangeSellers, verificationGrants } from '../../../../db/schema.js';
import { evaluateListingApproval, publicVerificationStatus } from '../../../../lib/verification-credentials.js';

export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const sellerId = Number(body.sellerId);
    const listingId = Number(body.listingId);
    const sessionToken = typeof body.sessionToken === 'string' ? body.sessionToken : '';
    if (!Number.isSafeInteger(sellerId) || sellerId <= 0 || !sessionToken
      || !Number.isSafeInteger(listingId) || listingId <= 0) {
      res.status(403).json({ error: 'Invalid seller credentials' });
      return;
    }

    const [listing] = await db
      .select({
        status: exchangeListings.status,
        publicVerificationId: exchangeListings.publicVerificationId,
      })
      .from(exchangeListings)
      .innerJoin(exchangeSellers, eq(exchangeListings.sellerId, exchangeSellers.id))
      .where(and(
        eq(exchangeListings.id, listingId),
        eq(exchangeSellers.id, sellerId),
        eq(exchangeSellers.sessionToken, sessionToken),
      ))
      .limit(1);
    if (!listing) {
      res.status(403).json({ error: 'Invalid listing or seller credentials' });
      return;
    }

    const grants = listing.publicVerificationId
      ? await db.select().from(verificationGrants)
        .where(eq(verificationGrants.subjectPublicId, listing.publicVerificationId))
      : [];
    const now = new Date();
    const approval = evaluateListingApproval(grants, now);

    res.setHeader('Cache-Control', 'private, no-store');
    res.json({
      status: listing.status,
      publicVerificationId: listing.publicVerificationId,
      approved: approval.approved,
      outstanding: approval.missing,
      verifications: publicVerificationStatus(grants, now),
    });
  } catch {
    res.status(500).json({ error: 'Listing status is unavailable.' });
  }
}

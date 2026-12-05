import type { Request, Response } from 'express';
import { and, eq } from 'drizzle-orm';
import { db } from '../../../../db/client.js';
import { exchangeListings, exchangeSellers } from '../../../../db/schema.js';
import { checkListingReadiness } from '../../../../lib/listing-readiness.js';
import { newPublicVerificationId } from '../../../../lib/verification-credentials.js';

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

    const [row] = await db
      .select({
        sellerRole: exchangeSellers.sellerRole,
        authorityDocumentDescription: exchangeSellers.authorityDocumentDescription,
        manufacturer: exchangeListings.manufacturer,
        model: exchangeListings.model,
        year: exchangeListings.year,
        serialNumber: exchangeListings.serialNumber,
        locationCountry: exchangeListings.locationCountry,
        askingPrice: exchangeListings.askingPrice,
        priceOnRequest: exchangeListings.priceOnRequest,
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

    // A listing owned by someone else is indistinguishable from a missing one.
    if (!row) {
      res.status(403).json({ error: 'Invalid listing or seller credentials' });
      return;
    }

    const readiness = checkListingReadiness({
      attested: body.attestAuthority === true,
      sellerRole: row.sellerRole,
      authorityDocumentDescription: row.authorityDocumentDescription,
      listing: row,
    });
    if (!readiness.ready) {
      res.status(422).json({ ok: false, status: row.status, missing: readiness.missing });
      return;
    }

    const publicVerificationId = row.publicVerificationId ?? newPublicVerificationId('lst');
    await db.update(exchangeListings)
      .set({ status: 'pending_review', publicVerificationId })
      .where(and(eq(exchangeListings.id, listingId), eq(exchangeListings.status, 'draft')));

    res.json({
      ok: true,
      status: 'pending_review',
      publicVerificationId,
      message: 'Submitted for review. The listing is not verified or public until Altivelor confirms aircraft identity and your authority to sell.',
    });
  } catch {
    res.status(500).json({ error: 'Listing submission failed' });
  }
}

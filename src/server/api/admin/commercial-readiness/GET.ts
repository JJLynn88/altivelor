import type { Request, Response } from 'express';
import { and, count, countDistinct, eq, gt, inArray, isNull, lte, sql } from 'drizzle-orm';
import { db } from '../../../db/client.js';
import { exchangeBuyers, exchangeListings, exchangeSellers, verificationGrants } from '../../../db/schema.js';
import { respond } from '../../../lib/room-http.js';
import { ServiceError } from '../../../lib/transaction-room-service.js';
import { evaluateListingApproval, type VerificationGrant } from '../../../lib/verification-credentials.js';
import type { CommercialSnapshot } from '../../../../lib/commercial-readiness.js';

export default async function handler(req: Request, res: Response) {
  await respond(req, res, async (principal): Promise<CommercialSnapshot> => {
    if (!principal.isAdmin) throw new ServiceError(403, 'Administrator access required.');

    return db.transaction(async (tx) => {
      const now = new Date();
      const grants = await tx.select({
        airframeId: exchangeListings.airframeId,
        listingId: exchangeListings.id,
        dimension: verificationGrants.dimension,
        scope: verificationGrants.scope,
        criteriaVersion: verificationGrants.criteriaVersion,
        issuedAt: verificationGrants.issuedAt,
        expiresAt: verificationGrants.expiresAt,
        revokedAt: verificationGrants.revokedAt,
      }).from(exchangeListings)
        .innerJoin(verificationGrants, eq(exchangeListings.publicVerificationId, verificationGrants.subjectPublicId))
        .where(and(
          eq(exchangeListings.status, 'active'),
          inArray(verificationGrants.dimension, ['authority', 'aircraft_identity']),
          isNull(verificationGrants.revokedAt),
          lte(verificationGrants.issuedAt, now),
          gt(verificationGrants.expiresAt, now),
        ));
      const byListing = new Map<number, { airframeId: number; grants: VerificationGrant[] }>();
      for (const { listingId, airframeId, ...grant } of grants) {
        if (airframeId === null) continue;
        const listing = byListing.get(listingId) ?? { airframeId, grants: [] };
        listing.grants.push({ ...grant, reviewerId: '' });
        byListing.set(listingId, listing);
      }
      const verifiedAirframes = new Set<number>();
      for (const { airframeId, grants: listingGrants } of byListing.values()) {
        if (evaluateListingApproval(listingGrants, now).approved) verifiedAirframes.add(airframeId);
      }

      const [brokers] = await tx.select({ total: countDistinct(sql`LOWER(TRIM(${exchangeSellers.email}))`) })
        .from(exchangeSellers).where(and(
          eq(exchangeSellers.status, 'active'),
          eq(exchangeSellers.sellerRole, 'broker'),
          eq(exchangeSellers.identityVerificationStatus, 'verified'),
          eq(exchangeSellers.authorityVerificationStatus, 'verified'),
        ));
      const [buyers] = await tx.select({ total: countDistinct(sql`LOWER(TRIM(${exchangeBuyers.email}))`) })
        .from(exchangeBuyers).where(and(
          eq(exchangeBuyers.status, 'active'),
          eq(exchangeBuyers.identityVerificationStatus, 'verified'),
          eq(exchangeBuyers.financialVerificationStatus, 'verified'),
          eq(exchangeBuyers.proofOfFundsStatus, 'verified'),
        ));
      const [pending] = await tx.select({ total: count() }).from(exchangeListings)
        .where(eq(exchangeListings.status, 'pending_review'));

      return {
        observedAt: now.toISOString(),
        verifiedInventory: verifiedAirframes.size,
        brokerRecords: brokers.total,
        qualifiedBuyerRecords: buyers.total,
        listingsAwaitingReview: pending.total,
      };
    });
  });
}

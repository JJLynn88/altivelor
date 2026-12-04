import type { Request, Response } from 'express';
import { db } from '../../../db/client.js';
import { exchangeMandates } from '../../../db/schema.js';
import { eq } from 'drizzle-orm';

export default async function handler(_req: Request, res: Response): Promise<void> {
  try {
    const mandates = await db.select({
      id: exchangeMandates.id,
      mandateRef: exchangeMandates.mandateRef,
      aircraftCategory: exchangeMandates.aircraftCategory,
      preferredManufacturers: exchangeMandates.preferredManufacturers,
      preferredModels: exchangeMandates.preferredModels,
      minYear: exchangeMandates.minYear,
      maxYear: exchangeMandates.maxYear,
      maxAirframeHours: exchangeMandates.maxAirframeHours,
      minRangeNm: exchangeMandates.minRangeNm,
      minPassengers: exchangeMandates.minPassengers,
      budgetRange: exchangeMandates.budgetRange,
      purchaseTimeline: exchangeMandates.purchaseTimeline,
      preferredDeliveryLocation: exchangeMandates.preferredDeliveryLocation,
      additionalRequirements: exchangeMandates.additionalRequirements,
      buyerIdentityProtected: exchangeMandates.buyerIdentityProtected,
      status: exchangeMandates.status,
      createdAt: exchangeMandates.createdAt,
    })
    .from(exchangeMandates)
    .where(eq(exchangeMandates.status, 'active'))
    .orderBy(exchangeMandates.createdAt);

    res.json({ mandates });
  } catch (err) {
    console.error('Exchange mandates GET error:', err);
    res.status(500).json({ error: 'Failed to fetch mandates', message: String(err) });
  }
}

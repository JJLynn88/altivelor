import type { Request, Response } from 'express';
import { db } from '../../../db/client.js';
import { exchangeMandates } from '../../../db/schema.js';
import { sql } from 'drizzle-orm';

export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    const body = req.body as Record<string, unknown>;
    const required = ['aircraftCategory', 'budgetRange', 'purchaseTimeline'];
    for (const f of required) {
      if (!body[f]) {
        res.status(400).json({ error: `Missing required field: ${f}` });
        return;
      }
    }

    // Generate mandate ref
    const countResult = await db.execute(sql`SELECT COUNT(*) as cnt FROM exchange_mandates`);
    const rows = countResult as unknown as { cnt: number }[];
    const count = rows[0]?.cnt ?? 0;
    const mandateRef = `ALT-M-${String(Number(count) + 46).padStart(4, '0')}`;

    const [result] = await db.insert(exchangeMandates).values({
      mandateRef,
      aircraftCategory: String(body.aircraftCategory),
      preferredManufacturers: body.preferredManufacturers ? String(body.preferredManufacturers) : undefined,
      preferredModels: body.preferredModels ? String(body.preferredModels) : undefined,
      minYear: body.minYear ? Number(body.minYear) : undefined,
      maxYear: body.maxYear ? Number(body.maxYear) : undefined,
      maxAirframeHours: body.maxAirframeHours ? Number(body.maxAirframeHours) : undefined,
      minRangeNm: body.minRangeNm ? Number(body.minRangeNm) : undefined,
      minPassengers: body.minPassengers ? Number(body.minPassengers) : undefined,
      budgetRange: String(body.budgetRange),
      purchaseTimeline: String(body.purchaseTimeline),
      preferredDeliveryLocation: body.preferredDeliveryLocation ? String(body.preferredDeliveryLocation) : undefined,
      additionalRequirements: body.additionalRequirements ? String(body.additionalRequirements) : undefined,
      buyerIdentityProtected: true,
    });

    res.status(201).json({
      ok: true,
      id: result.insertId,
      mandateRef,
      message: `Your mandate ${mandateRef} has been submitted. Altivelor will review and publish it to qualified sellers. Your identity will not be disclosed.`,
    });
  } catch (err) {
    console.error('Exchange mandate POST error:', err);
    res.status(500).json({ error: 'Mandate submission failed', message: String(err) });
  }
}

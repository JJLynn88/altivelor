import type { Request, Response } from 'express';
import { randomBytes } from 'node:crypto';
import { db } from '../../../db/client.js';
import { exchangeMandates } from '../../../db/schema.js';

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

    const mandateRef = `ALT-M-${randomBytes(6).toString('hex').toUpperCase()}`;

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
      status: 'pending_review',
    });

    res.status(201).json({
      ok: true,
      id: result.insertId,
      mandateRef,
      message: `Your mandate ${mandateRef} has been submitted for review. It is not publicly visible.`,
    });
  } catch (err) {
    console.error('Exchange mandate POST error:', err);
    res.status(500).json({ error: 'Mandate submission failed', message: String(err) });
  }
}

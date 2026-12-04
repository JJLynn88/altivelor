import type { Request, Response } from 'express';
import { db } from '../../../../db/client.js';
import { exchangeMandateResponses, exchangeMandates } from '../../../../db/schema.js';
import { eq } from 'drizzle-orm';

export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    const body = req.body as Record<string, unknown>;
    const required = ['mandateId', 'respondentRole', 'firstName', 'lastName', 'email', 'manufacturer', 'model', 'year'];
    for (const f of required) {
      if (!body[f]) {
        res.status(400).json({ error: `Missing required field: ${f}` });
        return;
      }
    }

    // Verify mandate exists and is active
    const mandates = await db.select({ id: exchangeMandates.id, status: exchangeMandates.status })
      .from(exchangeMandates)
      .where(eq(exchangeMandates.id, Number(body.mandateId)))
      .limit(1);
    if (mandates.length === 0) {
      res.status(404).json({ error: 'Mandate not found' });
      return;
    }
    if (mandates[0].status !== 'active') {
      res.status(409).json({ error: 'This mandate is no longer accepting responses' });
      return;
    }

    const [result] = await db.insert(exchangeMandateResponses).values({
      mandateId: Number(body.mandateId),
      respondentRole: String(body.respondentRole),
      firstName: String(body.firstName),
      lastName: String(body.lastName),
      email: String(body.email),
      phone: body.phone ? String(body.phone) : undefined,
      company: body.company ? String(body.company) : undefined,
      manufacturer: String(body.manufacturer),
      model: String(body.model),
      year: Number(body.year),
      serialNumber: body.serialNumber ? String(body.serialNumber) : undefined,
      totalAirframeHours: body.totalAirframeHours ? String(body.totalAirframeHours) : undefined,
      askingPrice: body.askingPrice ? String(body.askingPrice) : undefined,
      priceOnRequest: Boolean(body.priceOnRequest),
      locationCity: body.locationCity ? String(body.locationCity) : undefined,
      locationCountry: body.locationCountry ? String(body.locationCountry) : undefined,
      additionalNotes: body.additionalNotes ? String(body.additionalNotes) : undefined,
      brokerCompensationDisclosed: Boolean(body.brokerCompensationDisclosed),
      brokerCompensationTerms: body.brokerCompensationTerms ? String(body.brokerCompensationTerms) : undefined,
    });

    res.status(201).json({
      ok: true,
      id: result.insertId,
      message: 'Your response has been received. Altivelor will review your submission and, if the aircraft meets the mandate requirements, will facilitate a confidential introduction.',
    });
  } catch (err) {
    console.error('Mandate response POST error:', err);
    res.status(500).json({ error: 'Response submission failed', message: String(err) });
  }
}

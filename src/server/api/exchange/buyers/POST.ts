import type { Request, Response } from 'express';
import { db } from '../../../db/client.js';
import { exchangeBuyers } from '../../../db/schema.js';
import { randomBytes } from 'crypto';
import { newPublicVerificationId } from '../../../lib/verification-credentials.js';

export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    const body = req.body as Record<string, unknown>;
    const required = ['firstName', 'lastName', 'email', 'aircraftCategory', 'acquisitionBudgetMax', 'purchaseTimeline'];
    for (const f of required) {
      if (!body[f]) {
        res.status(400).json({ error: `Missing required field: ${f}` });
        return;
      }
    }

    const sessionToken = randomBytes(32).toString('hex');

    const publicVerificationId = newPublicVerificationId('byr');
    const [result] = await db.insert(exchangeBuyers).values({
      sessionToken,
      publicVerificationId,
      firstName: String(body.firstName),
      lastName: String(body.lastName),
      email: String(body.email),
      phone: body.phone ? String(body.phone) : undefined,
      company: body.company ? String(body.company) : undefined,
      country: body.country ? String(body.country) : undefined,
      passportCountry: body.passportCountry ? String(body.passportCountry) : undefined,
      aircraftCategory: String(body.aircraftCategory),
      preferredManufacturers: body.preferredManufacturers ? String(body.preferredManufacturers) : undefined,
      preferredModels: body.preferredModels ? String(body.preferredModels) : undefined,
      minYear: body.minYear ? Number(body.minYear) : undefined,
      maxYear: body.maxYear ? Number(body.maxYear) : undefined,
      maxAirframeHours: body.maxAirframeHours ? Number(body.maxAirframeHours) : undefined,
      minRangeNm: body.minRangeNm ? Number(body.minRangeNm) : undefined,
      minPassengers: body.minPassengers ? Number(body.minPassengers) : undefined,
      acquisitionBudgetMin: body.acquisitionBudgetMin ? String(body.acquisitionBudgetMin) : undefined,
      acquisitionBudgetMax: String(body.acquisitionBudgetMax),
      financingRequired: Boolean(body.financingRequired),
      financingNotes: body.financingNotes ? String(body.financingNotes) : undefined,
      purchaseTimeline: String(body.purchaseTimeline),
      preferredDeliveryLocation: body.preferredDeliveryLocation ? String(body.preferredDeliveryLocation) : undefined,
      primaryMissionDescription: body.primaryMissionDescription ? String(body.primaryMissionDescription) : undefined,
      annualFlightHours: body.annualFlightHours ? Number(body.annualFlightHours) : undefined,
      primaryBaseAirport: body.primaryBaseAirport ? String(body.primaryBaseAirport) : undefined,
      representedByBroker: Boolean(body.representedByBroker),
      brokerName: body.brokerName ? String(body.brokerName) : undefined,
      brokerFirm: body.brokerFirm ? String(body.brokerFirm) : undefined,
      brokerEmail: body.brokerEmail ? String(body.brokerEmail) : undefined,
      brokerCompensationDisclosed: Boolean(body.brokerCompensationDisclosed),
      brokerCompensationTerms: body.brokerCompensationTerms ? String(body.brokerCompensationTerms) : undefined,
      additionalNotes: body.additionalNotes ? String(body.additionalNotes) : undefined,
    });

    res.status(201).json({
      ok: true,
      id: result.insertId,
      sessionToken,
      publicVerificationId,
      message: 'Buyer registration received. Altivelor will review your submission and contact you to initiate identity and financial verification.',
    });
  } catch (err) {
    console.error('Exchange buyer POST error:', err);
    res.status(500).json({ error: 'Registration failed' });
  }
}

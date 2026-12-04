import type { Request, Response } from 'express';
import { db } from '../../db/client.js';
import { charterProfiles } from '../../db/schema.js';

export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    const body = req.body as Record<string, unknown>;

    const required = ['sessionId', 'aircraftManufacturer', 'aircraftModel', 'homeAirportIata', 'homeAirportName', 'annualPersonalHours', 'availableCharterDaysPerMonth'];
    for (const field of required) {
      if (!body[field]) {
        res.status(400).json({ error: `Missing required field: ${field}` });
        return;
      }
    }

    const [result] = await db.insert(charterProfiles).values({
      sessionId: String(body.sessionId),
      aircraftManufacturer: String(body.aircraftManufacturer),
      aircraftModel: String(body.aircraftModel),
      aircraftYear: body.aircraftYear ? Number(body.aircraftYear) : undefined,
      registrationNumber: body.registrationNumber ? String(body.registrationNumber) : undefined,
      homeAirportIata: String(body.homeAirportIata),
      homeAirportName: String(body.homeAirportName),
      annualPersonalHours: String(body.annualPersonalHours),
      availableCharterDaysPerMonth: Number(body.availableCharterDaysPerMonth),
      maxAnnualCharterHours: body.maxAnnualCharterHours ? Number(body.maxAnnualCharterHours) : undefined,
      minimumBookingNoticeHours: body.minimumBookingNoticeHours ? Number(body.minimumBookingNoticeHours) : 48,
      preferredDestinations: body.preferredDestinations ? JSON.stringify(body.preferredDestinations) : undefined,
      restrictedDates: body.restrictedDates ? JSON.stringify(body.restrictedDates) : undefined,
      operatingRestrictions: body.operatingRestrictions ? String(body.operatingRestrictions) : undefined,
      firstName: body.firstName ? String(body.firstName) : undefined,
      lastName: body.lastName ? String(body.lastName) : undefined,
      email: body.email ? String(body.email) : undefined,
      phone: body.phone ? String(body.phone) : undefined,
      company: body.company ? String(body.company) : undefined,
    });

    res.status(201).json({
      ok: true,
      id: (result as { insertId?: number }).insertId,
    });
  } catch (err) {
    console.error('POST /api/charter-profiles error:', err);
    res.status(500).json({ error: 'Failed to save charter profile', message: String(err) });
  }
}

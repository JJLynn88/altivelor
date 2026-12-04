import type { Request, Response } from 'express';
import { db } from '../../db/client.js';
import { charterProposalRequests } from '../../db/schema.js';

export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    const {
      firstName,
      lastName,
      email,
      phone,
      aircraftManufacturer,
      aircraftModel,
      aircraftYear,
      homeAirportIata,
      homeAirportName,
      annualPersonalHours,
      targetCharterHoursPerYear,
      additionalNotes,
    } = req.body as Record<string, unknown>;

    if (!firstName || !lastName || !email || !aircraftManufacturer || !aircraftModel) {
      res.status(400).json({ error: 'Missing required fields: firstName, lastName, email, aircraftManufacturer, aircraftModel' });
      return;
    }

    const [result] = await db.insert(charterProposalRequests).values({
      firstName: String(firstName),
      lastName: String(lastName),
      email: String(email),
      phone: phone ? String(phone) : undefined,
      aircraftManufacturer: String(aircraftManufacturer),
      aircraftModel: String(aircraftModel),
      aircraftYear: aircraftYear ? Number(aircraftYear) : undefined,
      homeAirportIata: homeAirportIata ? String(homeAirportIata) : undefined,
      homeAirportName: homeAirportName ? String(homeAirportName) : undefined,
      annualPersonalHours: annualPersonalHours ? String(annualPersonalHours) : undefined,
      targetCharterHoursPerYear: targetCharterHoursPerYear ? Number(targetCharterHoursPerYear) : undefined,
      additionalNotes: additionalNotes ? String(additionalNotes) : undefined,
      status: 'pending',
    });

    res.status(201).json({
      ok: true,
      id: (result as { insertId?: number }).insertId,
      message: 'Proposal request received. Altivelor will contact qualified operators on your behalf.',
    });
  } catch (err) {
    console.error('POST /api/charter-proposals error:', err);
    res.status(500).json({ error: 'Failed to submit proposal request', message: String(err) });
  }
}

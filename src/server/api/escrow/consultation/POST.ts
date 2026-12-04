import type { Request, Response } from 'express';
import { db } from '../../../db/client.js';
import { escrowConsultationRequests } from '../../../db/schema.js';

export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    const body = req.body as Record<string, unknown>;
    const required = ['firstName', 'lastName', 'email', 'role'];
    for (const f of required) {
      if (!body[f]) {
        res.status(400).json({ error: `Missing required field: ${f}` });
        return;
      }
    }

    const validRoles = ['buyer', 'seller', 'broker', 'legal_rep', 'other'] as const;
    type Role = typeof validRoles[number];
    const role = String(body.role) as Role;
    if (!validRoles.includes(role)) {
      res.status(400).json({ error: 'Invalid role value' });
      return;
    }

    await db.insert(escrowConsultationRequests).values({
      firstName: String(body.firstName),
      lastName: String(body.lastName),
      email: String(body.email),
      phone: body.phone ? String(body.phone) : undefined,
      company: body.company ? String(body.company) : undefined,
      role,
      aircraftDescription: body.aircraftDescription ? String(body.aircraftDescription) : undefined,
      estimatedTransactionValue: body.estimatedTransactionValue ? String(body.estimatedTransactionValue) : undefined,
      anticipatedClosingDate: body.anticipatedClosingDate ? String(body.anticipatedClosingDate) : undefined,
      notes: body.notes ? String(body.notes) : undefined,
    });

    res.status(201).json({
      ok: true,
      message: 'Consultation request received. Altivelor will respond when the settlement service is operational. This request does not establish an escrow arrangement or create any obligation.',
    });
  } catch (err) {
    console.error('Escrow consultation POST error:', err);
    res.status(500).json({ error: 'Submission failed', message: String(err) });
  }
}

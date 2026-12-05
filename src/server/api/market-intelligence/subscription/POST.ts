import type { Request, Response } from 'express';
import mysql from 'mysql2/promise';
import { getDatabaseCredentials } from '../../../db/config.js';

const VALID_TIERS = ['observer', 'analyst', 'professional', 'institutional'];
const VALID_TYPES = ['owner', 'family_office', 'financial_institution', 'insurer', 'aviation_professional', 'other'];

export default async function handler(req: Request, res: Response): Promise<void> {
  let conn: mysql.Connection | null = null;
  try {
    const b = req.body as Record<string, unknown>;
    if (!b.tier || !b.firstName || !b.lastName || !b.email || !b.subscriberType) {
      res.status(400).json({ error: 'tier, firstName, lastName, email, and subscriberType are required.' });
      return;
    }
    if (!VALID_TIERS.includes(String(b.tier))) {
      res.status(400).json({ error: `tier must be one of: ${VALID_TIERS.join(', ')}` });
      return;
    }
    if (!VALID_TYPES.includes(String(b.subscriberType))) {
      res.status(400).json({ error: `subscriberType must be one of: ${VALID_TYPES.join(', ')}` });
      return;
    }

    const cfg = getDatabaseCredentials();
    conn = await mysql.createConnection({
      host: cfg.host, port: cfg.port, user: cfg.user,
      password: cfg.password, database: cfg.database,
      ssl: { rejectUnauthorized: false },
    });

    await conn.execute(
      `INSERT INTO mi_subscriptions
         (tier, first_name, last_name, email, phone, company,
          subscriber_type, aircraft_of_interest, use_case)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        String(b.tier), String(b.firstName), String(b.lastName), String(b.email),
        b.phone ? String(b.phone) : null,
        b.company ? String(b.company) : null,
        String(b.subscriberType),
        b.aircraftOfInterest ? JSON.stringify(b.aircraftOfInterest) : null,
        b.useCase ? String(b.useCase) : null,
      ]
    );

    res.status(201).json({
      ok: true,
      message: 'Subscription inquiry received. Altivelor Market Intelligence will respond within two business days to discuss access, pricing, and data availability.',
    });
  } catch (err) {
    console.error('MI subscription POST error:', err);
    res.status(500).json({ error: 'Submission failed', message: String(err) });
  } finally {
    if (conn) await conn.end().catch(() => {});
  }
}

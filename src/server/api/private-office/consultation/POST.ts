import type { Request, Response } from 'express';
import mysql from 'mysql2/promise';
import { getDatabaseCredentials } from '../../../db/config.js';

export default async function handler(req: Request, res: Response): Promise<void> {
  let conn: mysql.Connection | null = null;
  try {
    const b = req.body as Record<string, unknown>;
    if (!b.firstName || !b.lastName || !b.email) {
      res.status(400).json({ error: 'firstName, lastName, and email are required.' });
      return;
    }

    const cfg = getDatabaseCredentials();
    conn = await mysql.createConnection({
      host: cfg.host, port: cfg.port, user: cfg.user,
      password: cfg.password, database: cfg.database,
      ssl: { rejectUnauthorized: false },
    });

    await conn.execute(
      `INSERT INTO private_office_consultations
         (first_name, last_name, email, phone, company, aircraft_description, services_requested, current_providers, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        String(b.firstName), String(b.lastName), String(b.email),
        b.phone ? String(b.phone) : null,
        b.company ? String(b.company) : null,
        b.aircraftDescription ? String(b.aircraftDescription) : null,
        b.servicesRequested ? JSON.stringify(b.servicesRequested) : null,
        b.currentProviders ? String(b.currentProviders) : null,
        b.notes ? String(b.notes) : null,
      ]
    );

    res.status(201).json({
      ok: true,
      message: 'Consultation request received. Altivelor will respond within two business days. This request does not create a client relationship or any obligation.',
    });
  } catch (err) {
    console.error('Private Office consultation POST error:', err);
    res.status(500).json({ error: 'Submission failed', message: String(err) });
  } finally {
    if (conn) await conn.end().catch(() => {});
  }
}

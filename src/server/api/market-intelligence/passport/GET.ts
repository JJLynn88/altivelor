import type { Request, Response } from 'express';
import mysql from 'mysql2/promise';
import { getDatabaseCredentials } from '../../../db/config.js';

export default async function handler(req: Request, res: Response): Promise<void> {
  let conn: mysql.Connection | null = null;
  try {
    const msn = req.query.msn as string | undefined;
    const id = req.query.id as string | undefined;

    if (!msn && !id) {
      res.status(400).json({ error: 'msn or id query parameter is required.' });
      return;
    }

    const cfg = getDatabaseCredentials();
    conn = await mysql.createConnection({
      host: cfg.host, port: cfg.port, user: cfg.user,
      password: cfg.password, database: cfg.database,
      ssl: { rejectUnauthorized: false },
    });

    const lookup = msn
      ? { column: 'msn', value: msn }
      : id
        ? { column: 'id', value: id }
        : null;
    if (!lookup) {
      res.status(400).json({ error: 'msn or id query parameter is required.' });
      return;
    }

    const [passports] = await conn.execute(
      `SELECT id, msn, manufacturer, model, variant,
              year_of_manufacture, delivery_date,
              mtow_lbs, range_nm, max_pax, engines,
              is_for_sale, created_at, updated_at
       FROM aircraft_passports
       WHERE is_public = 1 AND ${lookup.column} = ?`,
      [lookup.value]
    ) as [Record<string, unknown>[], unknown];

    if (passports.length === 0) {
      res.status(404).json({ error: 'Passport not found.' });
      return;
    }

    const passport = passports[0];
    const passportId = passport.id as number;

    const [records] = await conn.execute(
      `SELECT id, record_type, record_date, data_source
       FROM passport_records
       WHERE passport_id = ? AND is_confidential = 0 AND data_source = 'public'
       ORDER BY record_date DESC, created_at DESC`,
      [passportId]
    ) as [Record<string, unknown>[], unknown];

    res.json({
      passport,
      records,
      dataClassification: {
        public: 'Type certificate data, manufacturer specifications — from public sources.',
        sellerSupplied: 'Seller-supplied condition, maintenance, and operating details are withheld from this public response.',
        independentlyVerified: 'Independently verified diligence details are withheld from this public response.',
        confidential: 'Seller and owner identities, transaction prices, title details, and confidential records are not disclosed.',
      },
      disclaimer: 'This public passport includes only the aircraft identity and specifications selected for public disclosure. Conduct independent due diligence before relying on any information.',
    });
  } catch (err) {
    console.error('Passport GET error:', err);
    res.status(500).json({ error: 'Failed to fetch passport', message: String(err) });
  } finally {
    if (conn) await conn.end().catch(() => {});
  }
}

import type { Request, Response } from 'express';
import mysql from 'mysql2/promise';
import { getDatabaseCredentials } from '../../../../db/config.js';

const VALID_RECORD_TYPES = ['maintenance', 'inspection', 'engine', 'ownership', 'photo', 'refurbishment', 'title'];

export default async function handler(req: Request, res: Response): Promise<void> {
  let conn: mysql.Connection | null = null;
  try {
    const b = req.body as Record<string, unknown>;
    if (!b.passportId || !b.recordType || !b.title) {
      res.status(400).json({ error: 'passportId, recordType, and title are required.' });
      return;
    }
    if (!VALID_RECORD_TYPES.includes(String(b.recordType))) {
      res.status(400).json({ error: `recordType must be one of: ${VALID_RECORD_TYPES.join(', ')}` });
      return;
    }

    const cfg = getDatabaseCredentials();
    conn = await mysql.createConnection({
      host: cfg.host, port: cfg.port, user: cfg.user,
      password: cfg.password, database: cfg.database,
      ssl: { rejectUnauthorized: false },
    });

    // Verify passport exists
    const [passports] = await conn.execute(
      'SELECT id FROM aircraft_passports WHERE id = ?',
      [Number(b.passportId)]
    ) as [{ id: number }[], unknown];

    if (passports.length === 0) {
      res.status(404).json({ error: 'Passport not found.' });
      return;
    }

    const [result] = await conn.execute(
      `INSERT INTO passport_records
         (passport_id, record_type, record_date, title, description,
          facility, technician_cert, airframe_hours_at_event, landings_at_event,
          data_source, is_confidential,
          photo_url, photo_caption,
          owner_type, registration_country, ownership_start_date, ownership_end_date,
          lien_holder, lien_amount, lien_released)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        Number(b.passportId), String(b.recordType),
        b.recordDate ? String(b.recordDate) : null,
        String(b.title),
        b.description ? String(b.description) : null,
        b.facility ? String(b.facility) : null,
        b.technicianCert ? String(b.technicianCert) : null,
        b.airframeHoursAtEvent ? Number(b.airframeHoursAtEvent) : null,
        b.landingsAtEvent ? Number(b.landingsAtEvent) : null,
        b.dataSource ? String(b.dataSource) : 'seller_supplied',
        b.isConfidential ? 1 : 0,
        b.photoUrl ? String(b.photoUrl) : null,
        b.photoCaption ? String(b.photoCaption) : null,
        b.ownerType ? String(b.ownerType) : null,
        b.registrationCountry ? String(b.registrationCountry) : null,
        b.ownershipStartDate ? String(b.ownershipStartDate) : null,
        b.ownershipEndDate ? String(b.ownershipEndDate) : null,
        b.lienHolder ? String(b.lienHolder) : null,
        b.lienAmount ? Number(b.lienAmount) : null,
        b.lienReleased !== undefined ? (b.lienReleased ? 1 : 0) : null,
      ]
    ) as [{ insertId: number }, unknown];

    res.status(201).json({
      ok: true,
      recordId: (result as { insertId: number }).insertId,
      message: 'Passport record added. Seller-supplied records are not independently verified unless explicitly noted.',
    });
  } catch (err) {
    console.error('Passport record POST error:', err);
    res.status(500).json({ error: 'Failed to add record', message: String(err) });
  } finally {
    if (conn) await conn.end().catch(() => {});
  }
}

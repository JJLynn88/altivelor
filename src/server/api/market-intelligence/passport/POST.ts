import type { Request, Response } from 'express';
import mysql from 'mysql2/promise';
import { getDatabaseCredentials } from '../../../db/config.js';

export default async function handler(req: Request, res: Response): Promise<void> {
  let conn: mysql.Connection | null = null;
  try {
    const b = req.body as Record<string, unknown>;
    if (!b.msn || !b.manufacturer || !b.model) {
      res.status(400).json({ error: 'msn, manufacturer, and model are required.' });
      return;
    }

    const cfg = getDatabaseCredentials();
    conn = await mysql.createConnection({
      host: cfg.host, port: cfg.port, user: cfg.user,
      password: cfg.password, database: cfg.database,
      ssl: { rejectUnauthorized: false },
    });

    // Check for duplicate MSN
    const [existing] = await conn.execute(
      'SELECT id FROM aircraft_passports WHERE msn = ?',
      [String(b.msn)]
    ) as [{ id: number }[], unknown];

    if (existing.length > 0) {
      res.status(409).json({
        error: 'A passport already exists for this MSN.',
        existingId: existing[0].id,
        msn: String(b.msn),
      });
      return;
    }

    const [result] = await conn.execute(
      `INSERT INTO aircraft_passports
         (msn, registration, manufacturer, model, variant, year_of_manufacture, delivery_date,
          mtow_lbs, range_nm, max_pax, engines,
          seller_airframe_hours, seller_landings, seller_engine1_hours, seller_engine2_hours,
          seller_interior_condition, seller_damage_history, seller_asking_price,
          seller_asking_price_currency, seller_notes, seller_supplied_at,
          engine_program_enrolled, engine_program_name,
          airframe_program_enrolled, airframe_program_name,
          last_annual_inspection_date, next_inspection_due_date,
          title_search_completed, title_search_date, title_search_provider,
          liens_of_record, is_public, is_for_sale)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(),
               ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        String(b.msn), b.registration ? String(b.registration) : null,
        String(b.manufacturer), String(b.model),
        b.variant ? String(b.variant) : null,
        b.yearOfManufacture ? Number(b.yearOfManufacture) : null,
        b.deliveryDate ? String(b.deliveryDate) : null,
        b.mtowLbs ? Number(b.mtowLbs) : null,
        b.rangeNm ? Number(b.rangeNm) : null,
        b.maxPax ? Number(b.maxPax) : null,
        b.engines ? String(b.engines) : null,
        b.sellerAirframeHours ? Number(b.sellerAirframeHours) : null,
        b.sellerLandings ? Number(b.sellerLandings) : null,
        b.sellerEngine1Hours ? Number(b.sellerEngine1Hours) : null,
        b.sellerEngine2Hours ? Number(b.sellerEngine2Hours) : null,
        b.sellerInteriorCondition ? String(b.sellerInteriorCondition) : null,
        b.sellerDamageHistory ? String(b.sellerDamageHistory) : null,
        b.sellerAskingPrice ? Number(b.sellerAskingPrice) : null,
        b.sellerAskingPriceCurrency ? String(b.sellerAskingPriceCurrency) : 'USD',
        b.sellerNotes ? String(b.sellerNotes) : null,
        b.engineProgramEnrolled ? 1 : 0,
        b.engineProgramName ? String(b.engineProgramName) : null,
        b.airframeProgramEnrolled ? 1 : 0,
        b.airframeProgramName ? String(b.airframeProgramName) : null,
        b.lastAnnualInspectionDate ? String(b.lastAnnualInspectionDate) : null,
        b.nextInspectionDueDate ? String(b.nextInspectionDueDate) : null,
        b.titleSearchCompleted ? 1 : 0,
        b.titleSearchDate ? String(b.titleSearchDate) : null,
        b.titleSearchProvider ? String(b.titleSearchProvider) : null,
        b.liensOfRecord !== undefined ? (b.liensOfRecord ? 1 : 0) : null,
        b.isPublic ? 1 : 0,
        b.isForSale ? 1 : 0,
      ]
    ) as [{ insertId: number }, unknown];

    res.status(201).json({
      ok: true,
      passportId: (result as { insertId: number }).insertId,
      msn: String(b.msn),
      message: 'Digital Aircraft Passport created. All seller-supplied information is unverified until independently confirmed.',
    });
  } catch (err) {
    console.error('Passport POST error:', err);
    res.status(500).json({ error: 'Failed to create passport', message: String(err) });
  } finally {
    if (conn) await conn.end().catch(() => {});
  }
}

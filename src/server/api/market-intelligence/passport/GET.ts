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

    const [passports] = await conn.execute(
      `SELECT id, msn, registration, manufacturer, model, variant,
              year_of_manufacture, delivery_date,
              mtow_lbs, range_nm, max_pax, engines,
              seller_airframe_hours, seller_landings,
              seller_engine1_hours, seller_engine2_hours,
              seller_interior_condition, seller_damage_history,
              seller_asking_price, seller_asking_price_currency,
              seller_notes, seller_supplied_at,
              verified_airframe_hours, verified_landings,
              verified_engine1_hours, verified_engine2_hours,
              verified_interior_condition, verified_damage_history,
              verified_by, verified_at,
              engine_program_enrolled, engine_program_name,
              airframe_program_enrolled, airframe_program_name,
              last_annual_inspection_date, next_inspection_due_date,
              phase_inspection_current,
              title_search_completed, title_search_date,
              title_search_provider, liens_of_record,
              is_public, is_for_sale, created_at, updated_at
       FROM aircraft_passports
       WHERE ${msn ? 'msn = ?' : 'id = ?'}`,
      [msn !== undefined ? msn : (id as string)]
    ) as [Record<string, unknown>[], unknown];

    if (passports.length === 0) {
      res.status(404).json({ error: 'Passport not found.' });
      return;
    }

    const passport = passports[0];
    const passportId = passport.id as number;

    // Fetch records — exclude confidential records for public view
    const [records] = await conn.execute(
      `SELECT id, record_type, record_date, title, description,
              facility, technician_cert,
              airframe_hours_at_event, landings_at_event,
              data_source, verified_by, verified_at,
              photo_url, photo_caption,
              owner_type, registration_country,
              ownership_start_date, ownership_end_date,
              lien_holder, lien_released,
              created_at
       FROM passport_records
       WHERE passport_id = ? AND is_confidential = 0
       ORDER BY record_date DESC, created_at DESC`,
      [passportId]
    ) as [Record<string, unknown>[], unknown];

    res.json({
      passport,
      records,
      dataClassification: {
        public: 'Type certificate data, manufacturer specifications — from public sources.',
        sellerSupplied: 'Airframe hours, engine hours, condition, damage history, maintenance programs, inspection status — provided by seller and NOT independently verified unless marked otherwise.',
        independentlyVerified: 'Fields marked verified_* have been confirmed by an independent third party. The verifying party is identified.',
        confidential: 'Transaction prices, buyer/seller identities, and certain title details are confidential and not disclosed.',
      },
      disclaimer: 'Seller-supplied information has not been independently verified unless explicitly noted. Altivelor does not warrant the accuracy of seller-supplied data. Conduct independent due diligence before relying on any information in this passport.',
    });
  } catch (err) {
    console.error('Passport GET error:', err);
    res.status(500).json({ error: 'Failed to fetch passport', message: String(err) });
  } finally {
    if (conn) await conn.end().catch(() => {});
  }
}

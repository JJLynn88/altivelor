import type { Request, Response } from 'express';
import mysql from 'mysql2/promise';
import { getDatabaseCredentials } from '../../../db/config.js';

export default async function handler(_req: Request, res: Response): Promise<void> {
  let conn: mysql.Connection | null = null;
  try {
    const cfg = getDatabaseCredentials();
    conn = await mysql.createConnection({
      host: cfg.host, port: cfg.port, user: cfg.user,
      password: cfg.password, database: cfg.database,
      ssl: { rejectUnauthorized: false },
    });

    const [txnRows] = await conn.execute<mysql.RowDataPacket[]>(
      `SELECT id, txn_ref, status, aircraft_description, aircraft_year, aircraft_msn,
              purchase_price_display, initial_deposit_display, remaining_balance_display,
              commission_display, escrow_fee_display, closing_date,
              buyer_verification_status, seller_verification_status,
              purchase_agreement_status, title_lien_status, inspection_status,
              closing_conditions_met, closing_conditions_notes, settlement_instructions_status,
              demo_mode
       FROM escrow_transactions WHERE txn_ref = ? LIMIT 1`,
      ['ALT-ESC-0001']
    );

    if (!txnRows || txnRows.length === 0) {
      res.status(404).json({ error: 'Demo transaction not found. Run /api/admin/migrate-escrow first.' });
      return;
    }
    const txn = txnRows[0];

    const [eventRows] = await conn.execute<mysql.RowDataPacket[]>(
      `SELECT event_type, actor_role, description, created_at
       FROM escrow_events WHERE txn_id = ? ORDER BY created_at ASC`,
      [txn.id]
    );

    res.json({ transaction: txn, events: eventRows ?? [] });
  } catch (err) {
    console.error('Escrow demo transaction GET error:', err);
    res.status(500).json({ error: 'Failed to fetch demo transaction', message: String(err) });
  } finally {
    if (conn) await conn.end().catch(() => {});
  }
}

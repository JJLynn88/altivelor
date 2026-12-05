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
      multipleStatements: false,
    });

    // escrow_transactions
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS escrow_transactions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        txn_ref VARCHAR(32) NOT NULL UNIQUE,
        status VARCHAR(64) NOT NULL DEFAULT 'pending_deposit',
        aircraft_description VARCHAR(255),
        aircraft_year INT,
        aircraft_msn VARCHAR(64),
        purchase_price_display VARCHAR(64),
        initial_deposit_display VARCHAR(64),
        remaining_balance_display VARCHAR(64),
        commission_display VARCHAR(64),
        escrow_fee_display VARCHAR(64),
        closing_date DATE,
        buyer_verification_status VARCHAR(32) DEFAULT 'not_submitted',
        seller_verification_status VARCHAR(32) DEFAULT 'not_submitted',
        purchase_agreement_status VARCHAR(32) DEFAULT 'not_submitted',
        title_lien_status VARCHAR(32) DEFAULT 'not_initiated',
        inspection_status VARCHAR(32) DEFAULT 'not_scheduled',
        closing_conditions_met TINYINT(1) DEFAULT 0,
        closing_conditions_notes TEXT,
        settlement_instructions_status VARCHAR(32) DEFAULT 'not_issued',
        demo_mode TINYINT(1) NOT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    // escrow_events
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS escrow_events (
        id INT AUTO_INCREMENT PRIMARY KEY,
        txn_id INT NOT NULL,
        event_type VARCHAR(64) NOT NULL,
        actor_role VARCHAR(32) NOT NULL,
        description TEXT NOT NULL,
        is_demo TINYINT(1) NOT NULL DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // escrow_consultation_requests
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS escrow_consultation_requests (
        id INT AUTO_INCREMENT PRIMARY KEY,
        first_name VARCHAR(128) NOT NULL,
        last_name VARCHAR(128) NOT NULL,
        email VARCHAR(255) NOT NULL,
        phone VARCHAR(64),
        company VARCHAR(255),
        role VARCHAR(32) NOT NULL,
        aircraft_description VARCHAR(255),
        estimated_transaction_value VARCHAR(128),
        anticipated_closing_date VARCHAR(64),
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    res.json({ ok: true, message: 'Escrow tables created successfully.' });
  } catch (err) {
    console.error('Migrate escrow error:', err);
    res.status(500).json({ error: 'Migration failed', message: String(err) });
  } finally {
    if (conn) await conn.end().catch(() => {});
  }
}

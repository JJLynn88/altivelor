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

    // Seed demo transaction
    const [existingRows] = await conn.execute<mysql.RowDataPacket[]>(
      `SELECT id FROM escrow_transactions WHERE txn_ref = ? LIMIT 1`,
      ['ALT-ESC-0001']
    );

    let txnId: number;
    if (existingRows.length === 0) {
      const [insertResult] = await conn.execute<mysql.ResultSetHeader>(
        `INSERT INTO escrow_transactions (
          txn_ref, status, aircraft_description, aircraft_year, aircraft_msn,
          purchase_price_display, initial_deposit_display, remaining_balance_display,
          commission_display, escrow_fee_display, closing_date,
          buyer_verification_status, seller_verification_status,
          purchase_agreement_status, title_lien_status, inspection_status,
          closing_conditions_met, closing_conditions_notes, settlement_instructions_status, demo_mode
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          'ALT-ESC-0001', 'inspection_complete',
          'Gulfstream G600', 2021, '73041',
          '$38,500,000', '$3,850,000', '$34,650,000',
          '$770,000', '$19,250', '2026-12-19',
          'verified', 'verified',
          'executed', 'clear', 'complete',
          0,
          'Buyer financing confirmation pending. Seller delivery location confirmation pending.',
          'draft', 1,
        ]
      );
      txnId = insertResult.insertId;

      const events: [string, string, string][] = [
        ['transaction_opened', 'system', 'Transaction ALT-ESC-0001 opened in demonstration mode. No funds held.'],
        ['buyer_verification_submitted', 'buyer', 'Buyer identity and financial capability documentation submitted for verification.'],
        ['seller_verification_submitted', 'seller', 'Seller identity and authority-to-sell documentation submitted for verification.'],
        ['buyer_verification_complete', 'escrow_officer', 'Buyer verification complete. Identity and financial capability confirmed.'],
        ['seller_verification_complete', 'escrow_officer', 'Seller verification complete. Identity and authority to sell confirmed.'],
        ['purchase_agreement_received', 'legal_rep', 'Executed purchase agreement received and filed.'],
        ['title_search_initiated', 'escrow_officer', 'Title and lien search initiated with independent title company.'],
        ['title_clear_confirmed', 'escrow_officer', 'Title and lien search complete. Title confirmed clear of encumbrances.'],
        ['inspection_scheduled', 'buyer', 'Pre-purchase inspection scheduled at KBNA. Inspector: Aviation Technical Services.'],
        ['inspection_complete', 'escrow_officer', 'Pre-purchase inspection complete. No material discrepancies noted. Report filed in document vault.'],
        ['settlement_instructions_draft_issued', 'escrow_officer', 'Draft settlement instructions issued to buyer and seller legal representatives for review. Wire instructions not yet finalized.'],
      ];

      for (const [type, role, desc] of events) {
        await conn.execute(
          `INSERT INTO escrow_events (txn_id, event_type, actor_role, description, is_demo) VALUES (?, ?, ?, ?, 1)`,
          [txnId, type, role, desc]
        );
      }
    } else {
      txnId = existingRows[0].id as number;
    }

    res.json({ ok: true, message: 'Escrow tables created and demo transaction seeded.', txnId });
  } catch (err) {
    console.error('Migrate escrow error:', err);
    res.status(500).json({ error: 'Migration failed', message: String(err) });
  } finally {
    if (conn) await conn.end().catch(() => {});
  }
}

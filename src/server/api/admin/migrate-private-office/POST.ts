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

    // ── private_office_consultations ─────────────────────────────────────────
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS private_office_consultations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        first_name VARCHAR(128) NOT NULL,
        last_name VARCHAR(128) NOT NULL,
        email VARCHAR(255) NOT NULL,
        phone VARCHAR(64),
        company VARCHAR(255),
        aircraft_description VARCHAR(255),
        services_requested TEXT,
        current_providers TEXT,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // ── private_office_service_quotes ────────────────────────────────────────
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS private_office_service_quotes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        service_id VARCHAR(64) NOT NULL,
        first_name VARCHAR(128) NOT NULL,
        last_name VARCHAR(128) NOT NULL,
        email VARCHAR(255) NOT NULL,
        phone VARCHAR(64),
        company VARCHAR(255),
        aircraft_description VARCHAR(255),
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // ── private_office_provider_applications ─────────────────────────────────
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS private_office_provider_applications (
        id INT AUTO_INCREMENT PRIMARY KEY,
        company_name VARCHAR(255) NOT NULL,
        contact_name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        phone VARCHAR(64),
        website VARCHAR(255),
        service_categories TEXT NOT NULL,
        geographic_coverage TEXT,
        licenses_certifications TEXT,
        years_in_operation INT,
        description TEXT,
        status VARCHAR(32) NOT NULL DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    // ── private_office_providers (approved) ──────────────────────────────────
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS private_office_providers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        company_name VARCHAR(255) NOT NULL,
        service_category VARCHAR(64) NOT NULL,
        contact_name VARCHAR(255),
        email VARCHAR(255),
        phone VARCHAR(64),
        website VARCHAR(255),
        geographic_coverage TEXT,
        commission_rate_pct DECIMAL(5,2),
        commission_disclosed TINYINT(1) NOT NULL DEFAULT 1,
        negotiated_discount_pct DECIMAL(5,2),
        agreement_status VARCHAR(32) NOT NULL DEFAULT 'active',
        agreement_start_date DATE,
        agreement_end_date DATE,
        satisfaction_score DECIMAL(3,1),
        total_referrals INT NOT NULL DEFAULT 0,
        total_revenue_generated DECIMAL(15,2) NOT NULL DEFAULT 0,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    // ── private_office_referrals ──────────────────────────────────────────────
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS private_office_referrals (
        id INT AUTO_INCREMENT PRIMARY KEY,
        provider_id INT,
        service_id VARCHAR(64) NOT NULL,
        client_email VARCHAR(255) NOT NULL,
        referral_date DATE,
        status VARCHAR(32) NOT NULL DEFAULT 'pending',
        commission_amount DECIMAL(12,2),
        commission_paid TINYINT(1) NOT NULL DEFAULT 0,
        commission_disclosed_to_client TINYINT(1) NOT NULL DEFAULT 1,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    res.json({ ok: true, message: 'Private Office tables created.' });
  } catch (err) {
    console.error('Migrate private-office error:', err);
    res.status(500).json({ error: 'Migration failed', message: String(err) });
  } finally {
    if (conn) await conn.end().catch(() => {});
  }
}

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

    // ── aircraft_passports ────────────────────────────────────────────────────
    // One row per MSN. Public info vs seller-supplied vs verified clearly separated.
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS aircraft_passports (
        id INT AUTO_INCREMENT PRIMARY KEY,
        msn VARCHAR(64) NOT NULL UNIQUE COMMENT 'Manufacturer Serial Number — primary identifier',
        registration VARCHAR(32) COMMENT 'Current N-number or foreign registration',
        manufacturer VARCHAR(128) NOT NULL,
        model VARCHAR(128) NOT NULL,
        variant VARCHAR(64),
        year_of_manufacture INT,
        delivery_date DATE COMMENT 'Original delivery date from manufacturer',
        -- Public / type-certificate data
        mtow_lbs INT COMMENT 'Max takeoff weight lbs — public type cert data',
        range_nm INT COMMENT 'Published range nm — public type cert data',
        max_pax INT COMMENT 'Published max passengers — public type cert data',
        engines VARCHAR(128) COMMENT 'Engine model(s) — public',
        -- Seller-supplied (unverified)
        seller_airframe_hours DECIMAL(8,1),
        seller_landings INT,
        seller_engine1_hours DECIMAL(8,1),
        seller_engine2_hours DECIMAL(8,1),
        seller_engine3_hours DECIMAL(8,1),
        seller_engine4_hours DECIMAL(8,1),
        seller_interior_condition VARCHAR(32) COMMENT 'Excellent/Good/Fair/Poor — seller assessment',
        seller_damage_history TEXT COMMENT 'Seller-declared damage history',
        seller_asking_price DECIMAL(15,2),
        seller_asking_price_currency VARCHAR(8) DEFAULT 'USD',
        seller_notes TEXT,
        seller_supplied_at TIMESTAMP,
        -- Independently verified
        verified_airframe_hours DECIMAL(8,1),
        verified_landings INT,
        verified_engine1_hours DECIMAL(8,1),
        verified_engine2_hours DECIMAL(8,1),
        verified_interior_condition VARCHAR(32),
        verified_damage_history TEXT,
        verified_by VARCHAR(128) COMMENT 'Name of verifying party (inspection facility, etc.)',
        verified_at TIMESTAMP,
        -- Maintenance program enrollment (seller-supplied)
        engine_program_enrolled TINYINT(1) DEFAULT 0,
        engine_program_name VARCHAR(128),
        airframe_program_enrolled TINYINT(1) DEFAULT 0,
        airframe_program_name VARCHAR(128),
        -- Inspection status (seller-supplied)
        last_annual_inspection_date DATE,
        next_inspection_due_date DATE,
        phase_inspection_current TINYINT(1),
        -- Title information (seller-supplied, not legal advice)
        title_search_completed TINYINT(1) DEFAULT 0,
        title_search_date DATE,
        title_search_provider VARCHAR(128),
        liens_of_record TINYINT(1),
        -- Visibility
        is_public TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Whether passport is publicly searchable',
        is_for_sale TINYINT(1) NOT NULL DEFAULT 0,
        -- Timestamps
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    // ── passport_records ──────────────────────────────────────────────────────
    // Append-only log of events: maintenance, inspection, engine, ownership, photos, refurb
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS passport_records (
        id INT AUTO_INCREMENT PRIMARY KEY,
        passport_id INT NOT NULL,
        record_type VARCHAR(32) NOT NULL COMMENT 'maintenance|inspection|engine|ownership|photo|refurbishment|title',
        record_date DATE,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        facility VARCHAR(255) COMMENT 'Facility or provider name',
        technician_cert VARCHAR(128) COMMENT 'A&P cert number or IA designation if applicable',
        airframe_hours_at_event DECIMAL(8,1),
        landings_at_event INT,
        -- Source classification
        data_source VARCHAR(32) NOT NULL DEFAULT 'seller_supplied' COMMENT 'public|seller_supplied|independently_verified',
        verified_by VARCHAR(128),
        verified_at TIMESTAMP,
        -- Confidentiality
        is_confidential TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'If true, not shown publicly even on public passports',
        -- Photo records
        photo_url VARCHAR(512),
        photo_caption VARCHAR(255),
        -- Ownership records (anonymized for public view)
        owner_type VARCHAR(64) COMMENT 'Individual/Trust/LLC/Corporation — no names in public view',
        registration_country VARCHAR(64),
        ownership_start_date DATE,
        ownership_end_date DATE,
        -- Title records
        lien_holder VARCHAR(255),
        lien_amount DECIMAL(15,2),
        lien_released TINYINT(1),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // ── market_value_estimates ────────────────────────────────────────────────
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS market_value_estimates (
        id INT AUTO_INCREMENT PRIMARY KEY,
        -- Aircraft identity
        manufacturer VARCHAR(128) NOT NULL,
        model VARCHAR(128) NOT NULL,
        year_of_manufacture INT NOT NULL,
        -- Condition inputs
        airframe_hours DECIMAL(8,1),
        landings INT,
        engine1_hours DECIMAL(8,1),
        engine2_hours DECIMAL(8,1),
        engine_program_enrolled TINYINT(1) DEFAULT 0,
        airframe_program_enrolled TINYINT(1) DEFAULT 0,
        last_inspection_status VARCHAR(32) COMMENT 'current|overdue|unknown',
        interior_condition VARCHAR(32) COMMENT 'excellent|good|fair|poor',
        damage_history TINYINT(1) DEFAULT 0,
        damage_description TEXT,
        market_conditions VARCHAR(32) DEFAULT 'neutral' COMMENT 'strong|neutral|soft',
        -- Estimate output
        estimate_low DECIMAL(15,2),
        estimate_mid DECIMAL(15,2),
        estimate_high DECIMAL(15,2),
        estimate_currency VARCHAR(8) DEFAULT 'USD',
        estimate_basis TEXT COMMENT 'Narrative explanation of estimate basis',
        -- Methodology disclosure
        methodology_note TEXT,
        data_sources_note TEXT,
        -- Requester (optional, for follow-up)
        requester_email VARCHAR(255),
        requester_company VARCHAR(255),
        requester_type VARCHAR(64) COMMENT 'owner|buyer|insurer|lender|advisor|other',
        -- Timestamps
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // ── mi_subscriptions ──────────────────────────────────────────────────────
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS mi_subscriptions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        tier VARCHAR(32) NOT NULL COMMENT 'observer|analyst|professional|institutional',
        first_name VARCHAR(128) NOT NULL,
        last_name VARCHAR(128) NOT NULL,
        email VARCHAR(255) NOT NULL,
        phone VARCHAR(64),
        company VARCHAR(255),
        subscriber_type VARCHAR(64) NOT NULL COMMENT 'owner|family_office|financial_institution|insurer|aviation_professional|other',
        aircraft_of_interest TEXT COMMENT 'JSON array of manufacturer/model pairs',
        use_case TEXT,
        status VARCHAR(32) NOT NULL DEFAULT 'inquiry' COMMENT 'inquiry|pending|active|cancelled',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    // ── market_reference_data ─────────────────────────────────────────────────
    // Curated, clearly-labeled reference data — NOT presented as real transaction prices
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS market_reference_data (
        id INT AUTO_INCREMENT PRIMARY KEY,
        manufacturer VARCHAR(128) NOT NULL,
        model VARCHAR(128) NOT NULL,
        data_year INT NOT NULL,
        data_quarter INT COMMENT '1-4',
        -- Asking price ranges (from public listings — NOT transaction prices)
        asking_price_low DECIMAL(15,2) COMMENT 'Low end of observed asking prices — NOT transaction prices',
        asking_price_high DECIMAL(15,2) COMMENT 'High end of observed asking prices — NOT transaction prices',
        asking_price_median DECIMAL(15,2),
        asking_price_sample_size INT COMMENT 'Number of listings observed',
        -- Days on market
        avg_days_on_market INT,
        median_days_on_market INT,
        dom_sample_size INT,
        -- Fleet data (public sources)
        total_fleet_size INT COMMENT 'Approximate fleet size from public sources',
        units_for_sale INT COMMENT 'Approximate units listed for sale',
        pct_fleet_for_sale DECIMAL(5,2) COMMENT 'Percentage of fleet listed for sale',
        -- Production data (public sources)
        annual_deliveries INT COMMENT 'Annual deliveries from manufacturer reports',
        backlog_units INT COMMENT 'Reported backlog from manufacturer reports',
        -- Data quality
        data_source VARCHAR(255) NOT NULL COMMENT 'Source description — never invent',
        data_quality VARCHAR(32) NOT NULL DEFAULT 'indicative' COMMENT 'indicative|estimated|reported',
        disclosure_note TEXT NOT NULL COMMENT 'Required disclosure about data limitations',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    res.json({ ok: true, message: 'Market Intelligence tables created; no reference data was seeded.' });
  } catch (err) {
    console.error('Migrate market-intelligence error:', err);
    res.status(500).json({ error: 'Migration failed', message: String(err) });
  } finally {
    if (conn) await conn.end().catch(() => {});
  }
}

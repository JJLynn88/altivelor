import type { Request, Response } from 'express';
import { db } from '../../../db/client.js';
import { sql } from 'drizzle-orm';

// Creates all Exchange tables via raw SQL to avoid drizzle-kit TTY issues
export default async function handler(_req: Request, res: Response): Promise<void> {
  try {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS \`exchange_buyers\` (
        \`id\` int AUTO_INCREMENT PRIMARY KEY,
        \`session_token\` varchar(100) NOT NULL,
        \`first_name\` varchar(100) NOT NULL,
        \`last_name\` varchar(100) NOT NULL,
        \`email\` varchar(255) NOT NULL,
        \`phone\` varchar(50),
        \`company\` varchar(200),
        \`country\` varchar(100),
        \`passport_country\` varchar(100),
        \`aircraft_category\` varchar(100),
        \`preferred_manufacturers\` text,
        \`preferred_models\` text,
        \`min_year\` int,
        \`max_year\` int,
        \`max_airframe_hours\` int,
        \`min_range_nm\` int,
        \`min_passengers\` int,
        \`acquisition_budget_min\` decimal(15,2),
        \`acquisition_budget_max\` decimal(15,2),
        \`financing_required\` boolean DEFAULT false,
        \`financing_notes\` text,
        \`proof_of_funds_status\` varchar(50) DEFAULT 'not_submitted',
        \`purchase_timeline\` varchar(100),
        \`preferred_delivery_location\` varchar(200),
        \`primary_mission_description\` text,
        \`annual_flight_hours\` int,
        \`primary_base_airport\` varchar(10),
        \`represented_by_broker\` boolean DEFAULT false,
        \`broker_name\` varchar(200),
        \`broker_firm\` varchar(200),
        \`broker_email\` varchar(255),
        \`broker_compensation_disclosed\` boolean DEFAULT false,
        \`broker_compensation_terms\` text,
        \`identity_verification_status\` varchar(50) DEFAULT 'pending',
        \`financial_verification_status\` varchar(50) DEFAULT 'pending',
        \`altivelor_approved\` boolean DEFAULT false,
        \`approved_at\` timestamp NULL,
        \`additional_notes\` text,
        \`status\` varchar(50) DEFAULT 'pending',
        \`created_at\` timestamp DEFAULT (now()),
        \`updated_at\` timestamp DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS \`exchange_sellers\` (
        \`id\` int AUTO_INCREMENT PRIMARY KEY,
        \`session_token\` varchar(100) NOT NULL,
        \`first_name\` varchar(100) NOT NULL,
        \`last_name\` varchar(100) NOT NULL,
        \`email\` varchar(255) NOT NULL,
        \`phone\` varchar(50),
        \`company\` varchar(200),
        \`country\` varchar(100),
        \`seller_role\` varchar(100),
        \`authority_document_description\` text,
        \`authority_verification_status\` varchar(50) DEFAULT 'pending',
        \`represented_by_broker\` boolean DEFAULT false,
        \`broker_name\` varchar(200),
        \`broker_firm\` varchar(200),
        \`broker_email\` varchar(255),
        \`broker_compensation_disclosed\` boolean DEFAULT false,
        \`broker_compensation_terms\` text,
        \`identity_verification_status\` varchar(50) DEFAULT 'pending',
        \`altivelor_approved\` boolean DEFAULT false,
        \`approved_at\` timestamp NULL,
        \`status\` varchar(50) DEFAULT 'pending',
        \`created_at\` timestamp DEFAULT (now()),
        \`updated_at\` timestamp DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS \`exchange_listings\` (
        \`id\` int AUTO_INCREMENT PRIMARY KEY,
        \`seller_id\` int NOT NULL,
        \`manufacturer\` varchar(100) NOT NULL,
        \`model\` varchar(100) NOT NULL,
        \`year\` int NOT NULL,
        \`serial_number\` varchar(100) NOT NULL,
        \`registration_number\` varchar(50),
        \`registration_country\` varchar(100),
        \`asking_price\` decimal(15,2),
        \`price_on_request\` boolean DEFAULT false,
        \`currency\` varchar(10) DEFAULT 'USD',
        \`total_airframe_hours\` decimal(10,1),
        \`total_landings\` int,
        \`engine_program\` varchar(200),
        \`apu_program\` varchar(200),
        \`location_city\` varchar(100),
        \`location_country\` varchar(100),
        \`preferred_delivery_location\` varchar(200),
        \`damage_history\` boolean DEFAULT false,
        \`damage_history_notes\` text,
        \`previous_owners\` int,
        \`maintenance_records_description\` text,
        \`logbooks_available\` boolean DEFAULT false,
        \`title_clear_description\` text,
        \`seller_notes\` text,
        \`aircraft_verification_status\` varchar(50) DEFAULT 'pending',
        \`altivelor_verified\` boolean DEFAULT false,
        \`verified_at\` timestamp NULL,
        \`status\` varchar(50) DEFAULT 'draft',
        \`created_at\` timestamp DEFAULT (now()),
        \`updated_at\` timestamp DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT \`exl_seller_fk\` FOREIGN KEY (\`seller_id\`) REFERENCES \`exchange_sellers\`(\`id\`)
      )
    `);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS \`exchange_txns\` (
        \`id\` int AUTO_INCREMENT PRIMARY KEY,
        \`listing_id\` int NOT NULL,
        \`buyer_id\` int NOT NULL,
        \`seller_id\` int NOT NULL,
        \`commission_rate_pct\` decimal(5,2),
        \`commission_agreement_status\` varchar(50) DEFAULT 'pending',
        \`protected_intro_status\` varchar(50) DEFAULT 'pending',
        \`seller_approval_status\` varchar(50) DEFAULT 'pending',
        \`seller_approved_at\` timestamp NULL,
        \`stage\` varchar(100) DEFAULT 'introduction_pending',
        \`inspection_requested_at\` timestamp NULL,
        \`inspection_scheduled_at\` timestamp NULL,
        \`inspection_location\` varchar(200),
        \`inspection_notes\` text,
        \`title_verification_status\` varchar(50) DEFAULT 'not_initiated',
        \`escrow_status\` varchar(50) DEFAULT 'not_initiated',
        \`escrow_provider\` varchar(200),
        \`notes\` text,
        \`closed_at\` timestamp NULL,
        \`created_at\` timestamp DEFAULT (now()),
        \`updated_at\` timestamp DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT \`ext_listing_fk\` FOREIGN KEY (\`listing_id\`) REFERENCES \`exchange_listings\`(\`id\`),
        CONSTRAINT \`ext_buyer_fk\` FOREIGN KEY (\`buyer_id\`) REFERENCES \`exchange_buyers\`(\`id\`),
        CONSTRAINT \`ext_seller_fk\` FOREIGN KEY (\`seller_id\`) REFERENCES \`exchange_sellers\`(\`id\`)
      )
    `);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS \`exchange_messages\` (
        \`id\` int AUTO_INCREMENT PRIMARY KEY,
        \`transaction_id\` int NOT NULL,
        \`sender_role\` varchar(50) NOT NULL,
        \`sender_name\` varchar(200) NOT NULL,
        \`sender_email\` varchar(255),
        \`message_text\` text NOT NULL,
        \`is_system_message\` boolean DEFAULT false,
        \`created_at\` timestamp DEFAULT (now()),
        CONSTRAINT \`exm_txn_fk\` FOREIGN KEY (\`transaction_id\`) REFERENCES \`exchange_txns\`(\`id\`)
      )
    `);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS \`exchange_docs\` (
        \`id\` int AUTO_INCREMENT PRIMARY KEY,
        \`transaction_id\` int,
        \`listing_id\` int,
        \`document_type\` varchar(100) NOT NULL,
        \`document_name\` varchar(300) NOT NULL,
        \`document_description\` text,
        \`uploaded_by_role\` varchar(50) NOT NULL,
        \`uploaded_by_name\` varchar(200),
        \`access_level\` varchar(50) DEFAULT 'transaction_parties',
        \`file_url\` varchar(500),
        \`created_at\` timestamp DEFAULT (now()),
        CONSTRAINT \`exd_txn_fk\` FOREIGN KEY (\`transaction_id\`) REFERENCES \`exchange_txns\`(\`id\`),
        CONSTRAINT \`exd_listing_fk\` FOREIGN KEY (\`listing_id\`) REFERENCES \`exchange_listings\`(\`id\`)
      )
    `);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS \`exchange_offers\` (
        \`id\` int AUTO_INCREMENT PRIMARY KEY,
        \`transaction_id\` int NOT NULL,
        \`offer_amount\` decimal(15,2) NOT NULL,
        \`currency\` varchar(10) DEFAULT 'USD',
        \`offer_type\` varchar(50) DEFAULT 'purchase',
        \`contingencies\` text,
        \`closing_timeline_days\` int,
        \`deposit_amount\` decimal(15,2),
        \`inspection_contingency\` boolean DEFAULT true,
        \`financing_contingency\` boolean DEFAULT false,
        \`additional_terms\` text,
        \`status\` varchar(50) DEFAULT 'submitted',
        \`submitted_by_role\` varchar(50) NOT NULL,
        \`responded_at\` timestamp NULL,
        \`response_notes\` text,
        \`created_at\` timestamp DEFAULT (now()),
        \`updated_at\` timestamp DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT \`exo_txn_fk\` FOREIGN KEY (\`transaction_id\`) REFERENCES \`exchange_txns\`(\`id\`)
      )
    `);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS \`exchange_mandates\` (
        \`id\` int AUTO_INCREMENT PRIMARY KEY,
        \`buyer_id\` int,
        \`mandate_ref\` varchar(20) NOT NULL,
        \`aircraft_category\` varchar(100) NOT NULL,
        \`preferred_manufacturers\` text,
        \`preferred_models\` text,
        \`min_year\` int,
        \`max_year\` int,
        \`max_airframe_hours\` int,
        \`min_range_nm\` int,
        \`min_passengers\` int,
        \`budget_range\` varchar(100),
        \`purchase_timeline\` varchar(100),
        \`preferred_delivery_location\` varchar(200),
        \`additional_requirements\` text,
        \`buyer_identity_protected\` boolean DEFAULT true,
        \`status\` varchar(50) DEFAULT 'active',
        \`created_at\` timestamp DEFAULT (now()),
        \`updated_at\` timestamp DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT \`exmnd_buyer_fk\` FOREIGN KEY (\`buyer_id\`) REFERENCES \`exchange_buyers\`(\`id\`)
      )
    `);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS \`exchange_mandate_resp\` (
        \`id\` int AUTO_INCREMENT PRIMARY KEY,
        \`mandate_id\` int NOT NULL,
        \`respondent_role\` varchar(50) NOT NULL,
        \`first_name\` varchar(100) NOT NULL,
        \`last_name\` varchar(100) NOT NULL,
        \`email\` varchar(255) NOT NULL,
        \`phone\` varchar(50),
        \`company\` varchar(200),
        \`manufacturer\` varchar(100) NOT NULL,
        \`model\` varchar(100) NOT NULL,
        \`year\` int NOT NULL,
        \`serial_number\` varchar(100),
        \`total_airframe_hours\` decimal(10,1),
        \`asking_price\` decimal(15,2),
        \`price_on_request\` boolean DEFAULT false,
        \`location_city\` varchar(100),
        \`location_country\` varchar(100),
        \`additional_notes\` text,
        \`broker_compensation_disclosed\` boolean DEFAULT false,
        \`broker_compensation_terms\` text,
        \`status\` varchar(50) DEFAULT 'received',
        \`created_at\` timestamp DEFAULT (now()),
        CONSTRAINT \`exmr_mandate_fk\` FOREIGN KEY (\`mandate_id\`) REFERENCES \`exchange_mandates\`(\`id\`)
      )
    `);

    // Seed demo mandates
    await db.execute(sql`
      INSERT IGNORE INTO \`exchange_mandates\`
        (\`mandate_ref\`, \`aircraft_category\`, \`preferred_manufacturers\`, \`preferred_models\`,
         \`min_year\`, \`max_year\`, \`max_airframe_hours\`, \`min_range_nm\`, \`min_passengers\`,
         \`budget_range\`, \`purchase_timeline\`, \`preferred_delivery_location\`,
         \`additional_requirements\`, \`status\`)
      VALUES
        ('ALT-M-0041', 'Large Cabin', 'Gulfstream', 'G550, G600', 2015, NULL, 8000, 6000, 12,
         '$25M – $40M', 'Within 90 days', 'KPBI or KTEB',
         'Engine program enrollment required. No damage history. Prefer single-owner aircraft.', 'active'),
        ('ALT-M-0042', 'Ultra Long Range', 'Bombardier', 'Global 7500, Global 8000', 2019, NULL, 3000, 7000, 14,
         '$55M – $75M', 'Flexible, within 6 months', 'KLAX or KSFO',
         'Must be enrolled on Smart Parts Plus. Prefer low-cycle airframe.', 'active'),
        ('ALT-M-0043', 'Super Midsize', 'Cessna, Bombardier', 'Citation Longitude, Challenger 3500', 2018, NULL, 5000, 3500, 8,
         '$12M – $18M', 'Within 120 days', 'KBNA or KMEM',
         'Prefer aircraft with FANS 1/A+ and ADS-B Out. No charter history required.', 'active'),
        ('ALT-M-0044', 'Large Cabin', 'Dassault', 'Falcon 8X, Falcon 6X', 2017, NULL, 6000, 6450, 10,
         '$30M – $50M', 'Within 60 days', 'LFPB or EGLF',
         'European registration preferred. Must have EASA maintenance records.', 'active'),
        ('ALT-M-0045', 'Midsize', 'Embraer', 'Praetor 600', 2020, NULL, 2500, 4018, 9,
         '$14M – $20M', 'Within 90 days', 'SBGR or SBBR',
         'Brazilian-registered aircraft preferred. Proair or Embraer Executive Care enrollment.', 'active')
    `);

    res.json({ ok: true, message: 'Exchange tables created and demo mandates seeded.' });
  } catch (err) {
    console.error('Exchange migration error:', err);
    res.status(500).json({ error: 'Migration failed', message: String(err) });
  }
}

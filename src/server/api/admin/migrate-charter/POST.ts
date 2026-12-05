import type { Request, Response } from 'express';
import { db } from '../../../db/client.js';
import { sql } from 'drizzle-orm';

export default async function handler(_req: Request, res: Response): Promise<void> {
  try {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS \`charter_profiles\` (
        \`id\` int AUTO_INCREMENT PRIMARY KEY,
        \`session_id\` varchar(100) NOT NULL,
        \`aircraft_manufacturer\` varchar(100) NOT NULL,
        \`aircraft_model\` varchar(100) NOT NULL,
        \`aircraft_year\` int,
        \`registration_number\` varchar(50),
        \`home_airport_iata\` varchar(10) NOT NULL,
        \`home_airport_name\` varchar(200) NOT NULL,
        \`annual_personal_hours\` decimal(6,1) NOT NULL,
        \`available_charter_days_per_month\` int NOT NULL,
        \`max_annual_charter_hours\` int,
        \`minimum_booking_notice_hours\` int DEFAULT 48,
        \`preferred_destinations\` text,
        \`restricted_dates\` text,
        \`operating_restrictions\` text,
        \`first_name\` varchar(100),
        \`last_name\` varchar(100),
        \`email\` varchar(255),
        \`phone\` varchar(50),
        \`company\` varchar(200),
        \`created_at\` timestamp DEFAULT (now()),
        \`updated_at\` timestamp DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS \`charter_cal_events\` (
        \`id\` int AUTO_INCREMENT PRIMARY KEY,
        \`charter_profile_id\` int NOT NULL,
        \`event_type\` varchar(50) NOT NULL,
        \`title\` varchar(200),
        \`start_date\` varchar(20) NOT NULL,
        \`end_date\` varchar(20) NOT NULL,
        \`notes\` text,
        \`created_at\` timestamp DEFAULT (now()),
        CONSTRAINT \`cal_evt_profile_fk\` FOREIGN KEY (\`charter_profile_id\`) REFERENCES \`charter_profiles\`(\`id\`)
      )
    `);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS \`charter_proposals\` (
        \`id\` int AUTO_INCREMENT PRIMARY KEY,
        \`charter_profile_id\` int,
        \`first_name\` varchar(100) NOT NULL,
        \`last_name\` varchar(100) NOT NULL,
        \`email\` varchar(255) NOT NULL,
        \`phone\` varchar(50),
        \`aircraft_manufacturer\` varchar(100) NOT NULL,
        \`aircraft_model\` varchar(100) NOT NULL,
        \`aircraft_year\` int,
        \`home_airport_iata\` varchar(10),
        \`home_airport_name\` varchar(200),
        \`annual_personal_hours\` decimal(6,1),
        \`target_charter_hours_per_year\` int,
        \`additional_notes\` text,
        \`status\` varchar(50) DEFAULT 'pending',
        \`created_at\` timestamp DEFAULT (now()),
        CONSTRAINT \`prop_profile_fk\` FOREIGN KEY (\`charter_profile_id\`) REFERENCES \`charter_profiles\`(\`id\`)
      )
    `);

    res.json({ ok: true, message: 'Charter tables created successfully' });
  } catch (err) {
    console.error('Charter migration error:', err);
    res.status(500).json({ error: 'Migration failed', message: String(err) });
  }
}

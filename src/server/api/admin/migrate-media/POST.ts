import type { Request, Response } from 'express';
import { db } from '../../../db/client.js';
import { sql } from 'drizzle-orm';

/**
 * POST /api/admin/migrate-media
 *
 * Creates the media_assets and media_approval_history tables.
 * Safe to run multiple times (CREATE TABLE IF NOT EXISTS).
 * Protected by requireAdminKey middleware.
 */
export default async function handler(_req: Request, res: Response): Promise<void> {
  try {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS \`media_assets\` (
        \`id\`                   bigint         NOT NULL AUTO_INCREMENT,
        \`aircraft_id\`          varchar(100)   NOT NULL,
        \`aircraft_model\`       varchar(200)   NOT NULL,
        \`zone\`                 varchar(100)   NOT NULL,
        \`slot\`                 varchar(200)   NOT NULL,
        \`media_category\`       enum('exterior','cabin','flight-deck','galley','lavatory','baggage','floor-plan','other') NOT NULL,
        \`original_source_url\`  varchar(1000),
        \`copyright_holder\`     varchar(500),
        \`usage_rights\`         text,
        \`confirmed_model\`      varchar(200),
        \`model_verified\`       boolean        NOT NULL DEFAULT false,
        \`verification_note\`    text,
        \`staging_path\`         varchar(1000),
        \`approved_path\`        varchar(1000),
        \`mime_type\`            varchar(100),
        \`file_size_bytes\`      int,
        \`approval_status\`      enum('draft','pending-review','approved','rejected','withdrawn') NOT NULL DEFAULT 'draft',
        \`approved_by\`          varchar(255),
        \`approved_at\`          timestamp      NULL,
        \`rejected_by\`          varchar(255),
        \`rejected_at\`          timestamp      NULL,
        \`rejection_reason\`     text,
        \`submitted_by\`         varchar(255),
        \`created_at\`           timestamp      NOT NULL DEFAULT (now()),
        \`updated_at\`           timestamp      NOT NULL DEFAULT (now()),
        PRIMARY KEY (\`id\`),
        INDEX \`idx_aircraft_id\` (\`aircraft_id\`),
        INDEX \`idx_slot\` (\`slot\`),
        INDEX \`idx_approval_status\` (\`approval_status\`)
      )
    `);

    const upgrades = [
      "ALTER TABLE `media_assets` ADD COLUMN `airframe_id` bigint NULL",
      "ALTER TABLE `media_assets` ADD COLUMN `publication_rights_status` enum('unknown','review-required','approved','restricted','expired','revoked') NOT NULL DEFAULT 'unknown'",
      "ALTER TABLE `media_assets` ADD COLUMN `publication_scope` varchar(120) NULL",
      "ALTER TABLE `media_assets` ADD COLUMN `rights_valid_until` timestamp NULL",
      "ALTER TABLE `media_assets` ADD COLUMN `attribution_required` boolean NOT NULL DEFAULT false",
      "ALTER TABLE `media_assets` ADD COLUMN `rights_evidence_reference` varchar(500) NULL",
      "ALTER TABLE `media_assets` ADD COLUMN `rights_verification_id` bigint NULL",
    ];

    for (const upgrade of upgrades) {
      try {
        await db.execute(sql.raw(upgrade));
      } catch (error) {
        const findMysqlError = (value: unknown): { errno?: unknown; code?: unknown } | null => {
          if (typeof value !== 'object' || value === null) return null;
          const record = value as { errno?: unknown; code?: unknown; cause?: unknown };
          if (record.errno === 1060 || record.code === 'ER_DUP_FIELDNAME') return record;
          return findMysqlError(record.cause);
        };
        if (!findMysqlError(error)) throw error;
      }
    }

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS \`media_approval_history\` (
        \`id\`           bigint       NOT NULL AUTO_INCREMENT,
        \`asset_id\`     bigint       NOT NULL,
        \`action\`       enum('submitted','approved','rejected','withdrawn','reinstated') NOT NULL,
        \`performed_by\` varchar(255) NOT NULL,
        \`note\`         text,
        \`created_at\`   timestamp    NOT NULL DEFAULT (now()),
        PRIMARY KEY (\`id\`),
        INDEX \`idx_asset_id\` (\`asset_id\`)
      )
    `);

    res.json({
      ok: true,
      message: 'media_assets and media_approval_history tables created (or already exist).',
    });
  } catch (err) {
    console.error('[migrate-media] error:', err);
    res.status(500).json({ error: 'Migration failed', detail: String(err) });
  }
}

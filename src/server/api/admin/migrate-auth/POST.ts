import type { Request, Response } from 'express';
import { db } from '../../../db/client.js';
import { sql } from 'drizzle-orm';

/**
 * POST /api/admin/migrate-auth
 *
 * Creates the four BetterAuth tables (user, session, account, verification)
 * using CREATE TABLE IF NOT EXISTS — safe to run multiple times.
 *
 * The `user` table includes `is_admin` (boolean NOT NULL DEFAULT false),
 * which is required by the `additionalFields.isAdmin` config in auth.ts.
 *
 * Protected by requireAdminKey middleware (X-Admin-Key header).
 */
export default async function handler(_req: Request, res: Response): Promise<void> {
  try {
    // user — core identity table
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS \`user\` (
        \`id\`             varchar(36)  NOT NULL,
        \`name\`           varchar(255) NOT NULL,
        \`email\`          varchar(255) NOT NULL,
        \`email_verified\` boolean      NOT NULL DEFAULT false,
        \`image\`          varchar(512),
        \`is_admin\`       boolean      NOT NULL DEFAULT false,
        \`created_at\`     timestamp    NOT NULL DEFAULT (now()),
        \`updated_at\`     timestamp    NOT NULL DEFAULT (now()),
        CONSTRAINT \`user_id\`           PRIMARY KEY (\`id\`),
        CONSTRAINT \`user_email_unique\` UNIQUE      (\`email\`)
      )
    `);

    // session — active login sessions
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS \`session\` (
        \`id\`          varchar(36)  NOT NULL,
        \`expires_at\`  timestamp    NOT NULL,
        \`token\`       varchar(512) NOT NULL,
        \`created_at\`  timestamp    NOT NULL DEFAULT (now()),
        \`updated_at\`  timestamp    NOT NULL DEFAULT (now()),
        \`ip_address\`  varchar(64),
        \`user_agent\`  varchar(512),
        \`user_id\`     varchar(36)  NOT NULL,
        CONSTRAINT \`session_id\`           PRIMARY KEY (\`id\`),
        CONSTRAINT \`session_token_unique\` UNIQUE      (\`token\`)
      )
    `);

    // account — OAuth provider links and password hashes
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS \`account\` (
        \`id\`                       varchar(36)  NOT NULL,
        \`account_id\`               varchar(255) NOT NULL,
        \`provider_id\`              varchar(64)  NOT NULL,
        \`user_id\`                  varchar(36)  NOT NULL,
        \`access_token\`             text,
        \`refresh_token\`            text,
        \`id_token\`                 text,
        \`access_token_expires_at\`  timestamp    NULL,
        \`refresh_token_expires_at\` timestamp    NULL,
        \`scope\`                    varchar(512),
        \`password\`                 varchar(512),
        \`created_at\`               timestamp    NOT NULL DEFAULT (now()),
        \`updated_at\`               timestamp    NOT NULL DEFAULT (now()),
        CONSTRAINT \`account_id\` PRIMARY KEY (\`id\`)
      )
    `);

    // verification — email verification and password-reset tokens
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS \`verification\` (
        \`id\`         varchar(36)  NOT NULL,
        \`identifier\` varchar(255) NOT NULL,
        \`value\`      varchar(512) NOT NULL,
        \`expires_at\` timestamp    NOT NULL,
        \`created_at\` timestamp    DEFAULT (now()),
        \`updated_at\` timestamp    DEFAULT (now()),
        CONSTRAINT \`verification_id\` PRIMARY KEY (\`id\`)
      )
    `);

    // If the user table already existed without is_admin, add the column.
    // ALTER COLUMN IF EXISTS is not supported in all MySQL versions,
    // so we catch the duplicate-column error and treat it as a no-op.
    try {
      await db.execute(sql`
        ALTER TABLE \`user\`
          ADD COLUMN \`is_admin\` boolean NOT NULL DEFAULT false
      `);
    } catch (alterErr) {
      const msg = alterErr instanceof Error ? alterErr.message : String(alterErr);
      // ER_DUP_FIELDNAME (1060) — column already exists, nothing to do.
      if (!msg.includes('Duplicate column') && !msg.includes('ER_DUP_FIELDNAME') && !msg.includes('1060')) {
        throw alterErr;
      }
    }

    res.json({
      ok: true,
      message: 'BetterAuth tables created (user, session, account, verification). is_admin column ensured on user table.',
      tables: ['user', 'session', 'account', 'verification'],
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(JSON.stringify({ event: 'migrate-auth.error', error: message }));
    res.status(500).json({ ok: false, error: message });
  }
}

import { readFile } from 'node:fs/promises';
import { sql } from 'drizzle-orm';
import { db } from '../src/server/db/client.js';
import type { Request, Response } from 'express';
import authMigration from '../src/server/api/admin/migrate-auth/POST.js';
import charterMigration from '../src/server/api/admin/migrate-charter/POST.js';
import escrowMigration from '../src/server/api/admin/migrate-escrow/POST.js';
import exchangeMigration from '../src/server/api/admin/migrate-exchange/POST.js';
import mediaMigration from '../src/server/api/admin/migrate-media/POST.js';
import marketIntelligenceMigration from '../src/server/api/admin/migrate-market-intelligence/POST.js';
import privateOfficeMigration from '../src/server/api/admin/migrate-private-office/POST.js';
import { closeConnection } from '../src/server/db/client.js';

type Migration = (request: Request, response: Response) => Promise<void>;

async function runMigration(name: string, handler: Migration): Promise<void> {
  const response = {
    statusCode: 200,
    body: undefined as unknown,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(body: unknown) {
      this.body = body;
      return this;
    },
  } as unknown as Response;

  await handler({} as Request, response);
  if (response.statusCode >= 400) {
    throw new Error(`Supplemental migration "${name}" failed with HTTP ${response.statusCode}`);
  }
}

const migrations: [string, Migration][] = [
  ['authentication', authMigration],
  ['aircraft exchange', exchangeMigration],
  ['escrow', escrowMigration],
  ['charter', charterMigration],
  ['media management', mediaMigration],
  ['market intelligence', marketIntelligenceMigration],
  ['private office', privateOfficeMigration],
];

try {
  for (const [name, handler] of migrations) {
    await runMigration(name, handler);
    console.log(`Applied ${name} migration.`);
  }
  await db.execute(sql.raw(await readFile(new URL('./private-viewing-table.sql', import.meta.url), 'utf8')));
  await db.execute(sql.raw(await readFile(new URL('./private-listing-review-table.sql', import.meta.url), 'utf8')));
} finally {
  await closeConnection();
}

console.log('Supplemental database migrations completed.');

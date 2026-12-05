import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { getDatabaseCredentials } from './config.js';

let legacyDirectory: string;

afterEach(async () => {
  if (legacyDirectory) {
    await rm(legacyDirectory, { recursive: true, force: true });
    legacyDirectory = '';
  }
});

describe('getDatabaseCredentials', () => {
  it('loads portable DB_* environment variables', () => {
    expect(getDatabaseCredentials({
      DB_HOST: '127.0.0.1',
      DB_PORT: '3307',
      DB_USER: 'altivelor_dev',
      DB_PASSWORD: 'local-only',
      DB_NAME: 'altivelor_dev',
    })).toEqual({
      host: '127.0.0.1',
      port: 3307,
      user: 'altivelor_dev',
      password: 'local-only',
      database: 'altivelor_dev',
    });
  });

  it('accepts DB_PASS as a compatibility alias', () => {
    expect(getDatabaseCredentials({
      DB_HOST: 'localhost',
      DB_PORT: '3306',
      DB_USER: 'legacy_app',
      DB_PASS: 'legacy-local',
      DB_NAME: 'altivelor',
    }).password).toBe('legacy-local');
  });

  it('rejects partial environment configuration instead of silently falling back', () => {
    expect(() => getDatabaseCredentials({
      DB_HOST: '127.0.0.1',
      NOMAD_TASK_DIR: '/missing-local-config',
    })).toThrow(/Missing database environment variables/);
  });

  it('validates the database port', () => {
    expect(() => getDatabaseCredentials({
      DB_HOST: '127.0.0.1',
      DB_PORT: '70000',
      DB_USER: 'altivelor_dev',
      DB_PASSWORD: 'local-only',
      DB_NAME: 'altivelor_dev',
    })).toThrow(/DB_PORT must be an integer/);
  });

  it('retains the legacy Nomad config file fallback', async () => {
    legacyDirectory = await mkdtemp(join(tmpdir(), 'altivelor-db-config-'));
    await writeFile(join(legacyDirectory, 'config.json'), JSON.stringify({
      DATABASE: {
        VALUE: {
          HOST: 'legacy-db.internal',
          PORT: 3306,
          USERNAME: 'legacy_app',
          PASSWORD: 'legacy-local',
          NAME: 'altivelor',
        },
      },
    }));

    expect(getDatabaseCredentials({
      NOMAD_TASK_DIR: legacyDirectory,
    })).toEqual({
      host: 'legacy-db.internal',
      port: 3306,
      user: 'legacy_app',
      password: 'legacy-local',
      database: 'altivelor',
    });
  });
});

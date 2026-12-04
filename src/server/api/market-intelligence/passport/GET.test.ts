import type { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  createConnection: vi.fn(),
  getDatabaseCredentials: vi.fn(),
}));

vi.mock('mysql2/promise', () => ({
  default: { createConnection: mocks.createConnection },
}));
vi.mock('../../../db/config.js', () => ({
  getDatabaseCredentials: mocks.getDatabaseCredentials,
}));

import handler from './GET.js';

describe('public aircraft passport endpoint', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getDatabaseCredentials.mockReturnValue({
      host: '127.0.0.1',
      port: 3307,
      user: 'altivelor_dev',
      password: 'local-only',
      database: 'altivelor_dev',
    });
  });

  it('only returns explicitly public passports and public record fields', async () => {
    const connection = {
      execute: vi.fn()
        .mockResolvedValueOnce([[{ id: 8, msn: 'DEMO-MSN' }], []])
        .mockResolvedValueOnce([[{ id: 2, record_type: 'inspection' }], []]),
      end: vi.fn().mockResolvedValue(undefined),
    };
    mocks.createConnection.mockResolvedValue(connection);

    const response = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    } as unknown as Response;

    await handler(
      { query: { msn: 'DEMO-MSN' } } as unknown as Request,
      response,
    );

    const passportSql = String(connection.execute.mock.calls[0][0]).toLowerCase();
    const recordsSql = String(connection.execute.mock.calls[1][0]).toLowerCase();
    expect(passportSql).toContain('where is_public = 1');
    expect(passportSql).not.toMatch(/seller_|verified_|title_search|liens_of_record/);
    expect(recordsSql).toContain('is_confidential = 0');
    expect(recordsSql).toContain("data_source = 'public'");
    expect(recordsSql).not.toMatch(/airframe_hours|landings_at_event|description|facility|lien_holder|photo_url|owner_type/);
    expect(response.json).toHaveBeenCalledWith(expect.objectContaining({
      passport: { id: 8, msn: 'DEMO-MSN' },
      records: [{ id: 2, record_type: 'inspection' }],
    }));
    expect(connection.end).toHaveBeenCalledOnce();
  });

  it('returns not found for private passports without querying their records', async () => {
    const connection = {
      execute: vi.fn().mockResolvedValueOnce([[], []]),
      end: vi.fn().mockResolvedValue(undefined),
    };
    mocks.createConnection.mockResolvedValue(connection);

    const response = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    } as unknown as Response;

    await handler(
      { query: { msn: 'PRIVATE-MSN' } } as unknown as Request,
      response,
    );

    expect(response.status).toHaveBeenCalledWith(404);
    expect(connection.execute).toHaveBeenCalledOnce();
    expect(connection.end).toHaveBeenCalledOnce();
  });
});

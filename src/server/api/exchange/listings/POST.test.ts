import type { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MySqlDialect } from 'drizzle-orm/mysql-core';

const mocks = vi.hoisted(() => ({
  select: vi.fn(),
  execute: vi.fn(),
  insert: vi.fn(),
}));

vi.mock('../../../db/client.js', () => ({ db: mocks }));

import handler from './POST.js';

const listing = {
  sellerId: 7,
  sessionToken: 'seller-session-fixture',
  manufacturer: 'Synthetic manufacturer',
  model: 'Synthetic model',
  year: 2020,
  serialNumber: 'fixture-001',
};

function responseMock() {
  return {
    status: vi.fn().mockReturnThis(),
    json: vi.fn(),
  } as unknown as Response;
}

describe('exchange listing submission authorization', () => {
  beforeEach(() => vi.clearAllMocks());

  it('rejects missing credentials before querying the database', async () => {
    const response = responseMock();
    await handler({ body: { ...listing, sessionToken: undefined } } as Request, response);
    expect(response.status).toHaveBeenCalledWith(403);
    expect(mocks.select).not.toHaveBeenCalled();
  });

  it('rejects a token that does not belong to the requested seller', async () => {
    const query = {
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue([]),
    };
    mocks.select.mockReturnValue(query);
    const response = responseMock();
    await handler({ body: listing } as Request, response);

    const where = new MySqlDialect().sqlToQuery(query.where.mock.calls[0][0]);
    expect(where.params).toEqual(expect.arrayContaining([listing.sellerId, listing.sessionToken]));
    expect(response.status).toHaveBeenCalledWith(403);
    expect(mocks.execute).not.toHaveBeenCalled();
    expect(mocks.insert).not.toHaveBeenCalled();
  });

  it('creates an unverified draft for the authenticated seller', async () => {
    const query = {
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      limit: vi.fn()
        .mockResolvedValueOnce([{ id: listing.sellerId }])
        .mockResolvedValueOnce([]),
    };
    const values = vi.fn().mockResolvedValue([{ insertId: 42 }]);
    mocks.select.mockReturnValue(query);
    mocks.insert.mockReturnValue({ values });
    const response = responseMock();
    await handler({ body: listing } as Request, response);

    expect(values).toHaveBeenCalledWith(expect.objectContaining({ sellerId: 7, serialNumber: 'FIXTURE-001' }));
    expect(values.mock.calls[0][0]).not.toHaveProperty('altivelorVerified');
    expect(values.mock.calls[0][0]).not.toHaveProperty('status');
    expect(response.status).toHaveBeenCalledWith(201);
  });

  it('rejects duplicate serials without echoing private aircraft identifiers', async () => {
    const query = {
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      limit: vi.fn()
        .mockResolvedValueOnce([{ id: listing.sellerId }])
        .mockResolvedValueOnce([{ id: 99 }]),
    };
    mocks.select.mockReturnValue(query);
    const response = responseMock();
    await handler({ body: listing } as Request, response);

    expect(response.status).toHaveBeenCalledWith(409);
    expect(JSON.stringify(vi.mocked(response.json).mock.calls)).not.toContain('FIXTURE-001');
    expect(mocks.insert).not.toHaveBeenCalled();
  });
});
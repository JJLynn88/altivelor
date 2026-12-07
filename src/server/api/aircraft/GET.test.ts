import type { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MySqlDialect } from 'drizzle-orm/mysql-core';
import { publicAircraftFields } from './public-fields.js';

const mocks = vi.hoisted(() => ({ select: vi.fn() }));
vi.mock('../../db/client.js', () => ({ db: { select: mocks.select } }));

import listHandler from './GET.js';
import detailHandler from './[id]/GET.js';
import compareHandler from './compare/GET.js';

const publicRow = {
  id: 12,
  manufacturer: 'Demo Manufacturer',
  model: 'Development Fixture',
  year: 2020,
  askingPrice: null,
  priceOnRequest: true,
};

function responseMock() {
  return {
    status: vi.fn().mockReturnThis(),
    json: vi.fn(),
  } as unknown as Response;
}

function createListQuery(rows: typeof publicRow[]) {
  const query = {
    from: vi.fn(() => query),
    where: vi.fn((_condition: import('drizzle-orm').SQL) => query),
    orderBy: vi.fn(() => query),
    limit: vi.fn(() => query),
    offset: vi.fn().mockResolvedValue(rows),
  };
  return query;
}

describe('public aircraft endpoints', () => {
  beforeEach(() => vi.clearAllMocks());

  it('ignores requests for private statuses and selects only public fields', async () => {
    const countQuery = {
      from: vi.fn(() => countQuery),
      where: vi.fn().mockResolvedValue([{ count: 1 }]),
    };
    const rowsQuery = createListQuery([publicRow]);
    mocks.select
      .mockReturnValueOnce(countQuery)
      .mockReturnValueOnce(rowsQuery);
    const response = responseMock();

    await listHandler({
      query: { status: 'draft', off_market: 'true', damage_history: 'true', ids: '12,13', search: 'Gulfstream G700%', min_cabin_height: '70' },
    } as unknown as Request, response);

    const dialect = new MySqlDialect();
    const where = dialect.sqlToQuery(rowsQuery.where.mock.calls[0][0]);
    expect(where.params).toEqual(expect.arrayContaining(['active', false, 12, 13, '70', '%Gulfstream G700!%%']));
    expect(dialect.sqlToQuery(publicAircraftFields.askingPrice).sql).toContain('then null');
    expect(mocks.select).toHaveBeenNthCalledWith(2, publicAircraftFields);
    expect(response.json).toHaveBeenCalledWith(expect.objectContaining({
      data: [publicRow],
    }));

  });

  it('applies public visibility and field selection to detail and comparison queries', async () => {
    const detailQuery = {
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue([publicRow]),
    };
    mocks.select.mockReturnValueOnce(detailQuery);
    const detailResponse = responseMock();
    await detailHandler({
      params: { id: '12' },
    } as unknown as Request<{ id: string }>, detailResponse);

    expect(mocks.select).toHaveBeenCalledWith(publicAircraftFields);
    const detailWhere = new MySqlDialect().sqlToQuery(detailQuery.where.mock.calls[0][0]);
    expect(detailWhere.params).toEqual(expect.arrayContaining(['active', false, 12]));

    const compareQuery = {
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockResolvedValue([publicRow]),
    };
    mocks.select.mockReturnValueOnce(compareQuery);
    const compareResponse = responseMock();
    await compareHandler({
      query: { ids: '12' },
    } as unknown as Request, compareResponse);

    expect(mocks.select).toHaveBeenCalledWith(publicAircraftFields);
    const compareWhere = new MySqlDialect().sqlToQuery(compareQuery.where.mock.calls[0][0]);
    expect(compareWhere.params).toContain('active');
    expect(compareWhere.params).toContain(false);
    expect(compareResponse.json).toHaveBeenCalledWith([publicRow]);
  });
});

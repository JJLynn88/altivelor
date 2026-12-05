import type { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MySqlDialect } from 'drizzle-orm/mysql-core';
import { memberConsentEvents, memberPreferences } from '../../db/schema.js';

const mocks = vi.hoisted(() => ({
  select: vi.fn(),
  transaction: vi.fn(),
  getMemberId: vi.fn(),
}));
vi.mock('../../db/client.js', () => ({ db: { select: mocks.select, transaction: mocks.transaction } }));
vi.mock('../../lib/member-session.js', () => ({ getAuthenticatedMemberId: mocks.getMemberId }));

import getHandler from './preferences/GET.js';
import putHandler from './preferences/PUT.js';
import deleteHandler from './preferences/DELETE.js';

function responseMock() {
  return {
    status: vi.fn().mockReturnThis(),
    json: vi.fn(),
    setHeader: vi.fn(),
  } as unknown as Response;
}

function requestMock(body: unknown = {}) {
  return { body, headers: {} } as unknown as Request;
}

describe('authenticated member preferences API', () => {
  beforeEach(() => vi.clearAllMocks());

  it('scopes reads to the authenticated user across two independent accounts', async () => {
    const preferenceQuery = {
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      limit: vi.fn(),
    };
    const consentQuery = {
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      orderBy: vi.fn(),
    };

    for (const [userId, airport] of [['owner-a', 'JFK'], ['owner-b', 'SFO']]) {
      mocks.getMemberId.mockResolvedValueOnce(userId);
      preferenceQuery.limit.mockResolvedValueOnce([{ homeAirportIata: airport }]);
      consentQuery.orderBy.mockResolvedValueOnce([{ consentType: 'monthly_digest', enabled: false }]);
      mocks.select
        .mockReturnValueOnce(preferenceQuery)
        .mockReturnValueOnce(consentQuery);
      const response = responseMock();
      await getHandler(requestMock(), response);
      expect(response.json).toHaveBeenCalledWith({
        preferences: { homeAirportIata: airport },
        consentHistory: [{ consentType: 'monthly_digest', enabled: false }],
      });
      const whereQuery = new MySqlDialect().sqlToQuery(preferenceQuery.where.mock.calls.at(-1)?.[0]);
      expect(whereQuery.params).toContain(userId);
      const consentWhere = new MySqlDialect().sqlToQuery(consentQuery.where.mock.calls.at(-1)?.[0]);
      expect(consentWhere.params).toContain(userId);
    }
  });

  it('rejects unauthenticated access before reading or writing preferences', async () => {
    mocks.getMemberId.mockResolvedValue(null);
    const response = responseMock();
    await putHandler(requestMock({ monthlyDigestEnabled: true }), response);
    expect(response.status).toHaveBeenCalledWith(401);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it('rejects a client-supplied user ID instead of allowing cross-account writes', async () => {
    mocks.getMemberId.mockResolvedValue('owner-b');
    const response = responseMock();
    await putHandler(requestMock({ userId: 'owner-a', monthlyDigestEnabled: true }), response);
    expect(response.status).toHaveBeenCalledWith(400);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it('writes preferences and consent events using only the authenticated user ID', async () => {
    mocks.getMemberId.mockResolvedValue('owner-b');
    const selectQuery = {
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue([{
        homeAirportIata: null,
        distanceUnits: 'imperial',
        serviceUpdatesEnabled: false,
        monthlyDigestEnabled: true,
        lifecycleRemindersEnabled: false,
      }]),
    };
    const inserted: Array<{ table: unknown; values: unknown }> = [];
    const tx = {
      select: vi.fn(() => selectQuery),
      insert: vi.fn((table: unknown) => ({
        values: vi.fn((values: unknown) => {
          inserted.push({ table, values });
          return { onDuplicateKeyUpdate: vi.fn().mockResolvedValue(undefined) };
        }),
      })),
    };
    mocks.transaction.mockImplementation(async (callback) => callback(tx));

    const response = responseMock();
    await putHandler(requestMock({ monthlyDigestEnabled: false, homeAirportIata: 'jfk' }), response);

    expect(inserted[0]).toEqual({
      table: memberPreferences,
      values: expect.objectContaining({
        userId: 'owner-b',
        homeAirportIata: 'JFK',
        monthlyDigestEnabled: false,
      }),
    });
    expect(inserted[1]).toEqual({
      table: memberConsentEvents,
      values: [{
        userId: 'owner-b',
        consentType: 'monthly_digest',
        enabled: false,
        policyVersion: 'member-preferences-v1',
        source: 'member-settings',
      }],
    });
    expect(response.json).toHaveBeenCalledWith({
      preferences: expect.objectContaining({ userId: 'owner-b', homeAirportIata: 'JFK' }),
    });
  });

  it('deletes only the authenticated account preferences and consent history', async () => {
    mocks.getMemberId.mockResolvedValue('owner-b');
    const where = vi.fn().mockResolvedValue(undefined);
    const tx = { delete: vi.fn(() => ({ where })) };
    mocks.transaction.mockImplementation(async (callback) => callback(tx));
    const response = responseMock();

    await deleteHandler(requestMock(), response);

    expect(tx.delete).toHaveBeenNthCalledWith(1, memberConsentEvents);
    expect(tx.delete).toHaveBeenNthCalledWith(2, memberPreferences);
    expect(where).toHaveBeenCalledTimes(2);
    for (const [condition] of where.mock.calls) {
      const query = new MySqlDialect().sqlToQuery(condition);
      expect(query.params).toContain('owner-b');
    }
    expect(response.json).toHaveBeenCalledWith({ ok: true });
  });
});

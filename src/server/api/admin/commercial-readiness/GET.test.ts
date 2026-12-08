import type { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import handler from './GET';

const mocks = vi.hoisted(() => ({ getSession: vi.fn(), transaction: vi.fn() }));
vi.mock('../../../db/client.js', () => ({ db: { transaction: mocks.transaction } }));
vi.mock('../../../../lib/auth/auth.js', () => ({ getAuth: () => ({ api: { getSession: mocks.getSession } }) }));

async function request() {
  const req = { method: 'GET', protocol: 'https', headers: { host: 'example.test' }, get: (header: string) => header === 'host' ? 'example.test' : undefined, originalUrl: '/api/admin/commercial-readiness' };
  const res = { setHeader: vi.fn(), status: vi.fn().mockReturnThis(), json: vi.fn() };
  await handler(req as unknown as Request, res as unknown as Response);
  return res;
}

describe('commercial readiness access and aggregation', () => {
  beforeEach(() => vi.resetAllMocks());

  it('rejects anonymous and non-admin sessions before accessing the database', async () => {
    mocks.getSession.mockResolvedValueOnce(null).mockResolvedValueOnce({ user: { id: 'member', isAdmin: false } });
    expect((await request()).status).toHaveBeenCalledWith(401);
    expect((await request()).status).toHaveBeenCalledWith(403);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it('counts approved airframes once and excludes listings whose grants cover different versions', async () => {
    mocks.getSession.mockResolvedValue({ user: { id: 'reviewer', isAdmin: true } });
    const grant = {
      scope: 'Synthetic scope',
      issuedAt: new Date('2020-01-01'),
      expiresAt: new Date('2099-01-01'),
      revokedAt: null,
    };
    const rows = [
      { ...grant, airframeId: 1, listingId: 1, dimension: 'authority', criteriaVersion: '1' },
      { ...grant, airframeId: 1, listingId: 1, dimension: 'aircraft_identity', criteriaVersion: '1' },
      { ...grant, airframeId: 1, listingId: 2, dimension: 'authority', criteriaVersion: '1' },
      { ...grant, airframeId: 1, listingId: 2, dimension: 'aircraft_identity', criteriaVersion: '1' },
      { ...grant, airframeId: 2, listingId: 3, dimension: 'authority', criteriaVersion: '1' },
      { ...grant, airframeId: 2, listingId: 3, dimension: 'aircraft_identity', criteriaVersion: '2' },
    ];
    const select = vi.fn();
    for (const result of [rows, [{ total: 2 }], [{ total: 3 }], [{ total: 4 }]]) {
      const query = { from: vi.fn().mockReturnThis(), innerJoin: vi.fn().mockReturnThis(), where: vi.fn().mockResolvedValue(result) };
      select.mockReturnValueOnce(query);
    }
    mocks.transaction.mockImplementation(run => run({ select }));

    const res = await request();
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', 'no-store');
    expect(res.json).toHaveBeenCalledWith({
      observedAt: expect.any(String),
      verifiedInventory: 1,
      brokerRecords: 2,
      qualifiedBuyerRecords: 3,
      listingsAwaitingReview: 4,
    });
  });
});

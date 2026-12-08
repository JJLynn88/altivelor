import type { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ select: vi.fn() }));
vi.mock('../../../../db/client.js', () => ({ db: { select: mocks.select } }));

import handler from './GET.js';

function responseMock() {
  return { status: vi.fn().mockReturnThis(), json: vi.fn(), setHeader: vi.fn() } as unknown as Response;
}

function queryReturning(rows: unknown[]) {
  const query = { from: vi.fn().mockReturnThis(), where: vi.fn().mockResolvedValue(rows) };
  mocks.select.mockReturnValue(query);
  return query;
}

const future = new Date(Date.now() + 86_400_000);
const past = new Date(Date.now() - 86_400_000);
const base = { scope: 'listing-representation', criteriaVersion: '2026.1', issuedAt: past, revokedAt: null };

describe('public verification status', () => {
  beforeEach(() => vi.clearAllMocks());

  it('rejects malformed identifiers before querying', async () => {
    const response = responseMock();
    await handler({ params: { subjectId: "x'; DROP" } } as unknown as Request, response);
    expect(response.status).toHaveBeenCalledWith(400);
    expect(mocks.select).not.toHaveBeenCalled();
  });

  it('returns only whitelisted status fields and withholds funds verification', async () => {
    queryReturning([
      { ...base, dimension: 'authority', expiresAt: future },
      { ...base, dimension: 'funds_verified', expiresAt: future },
    ]);
    const response = responseMock();
    await handler({ params: { subjectId: 'lst_abcdef123' } } as unknown as Request, response);

    const body = (response.json as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(body.verifications).toHaveLength(1);
    expect(body.verifications[0]).toMatchObject({ dimension: 'authority', status: 'active' });
    expect(JSON.stringify(body)).not.toMatch(/reviewer|evidence|funds/i);
    expect(response.setHeader).toHaveBeenCalledWith('Cache-Control', 'no-store');
  });

  it('reflects revoked and expired grants immediately', async () => {
    queryReturning([
      { ...base, dimension: 'identity', expiresAt: future, revokedAt: past },
      { ...base, dimension: 'authority', expiresAt: past },
    ]);
    const response = responseMock();
    await handler({ params: { subjectId: 'brk_abcdef123' } } as unknown as Request, response);
    const statuses = (response.json as ReturnType<typeof vi.fn>).mock.calls[0][0].verifications
      .map((entry: { status: string }) => entry.status);
    expect(statuses).toEqual(['revoked', 'expired']);
  });

  it('requires matching criteria and excludes future grants from the public result', async () => {
    queryReturning([
      { ...base, dimension: 'authority', expiresAt: future },
      { ...base, dimension: 'aircraft_identity', criteriaVersion: '2026.2', expiresAt: future },
      { ...base, dimension: 'aircraft_identity', issuedAt: future, expiresAt: new Date(future.getTime() + 1000) },
    ]);
    const response = responseMock();
    await handler({ params: { subjectId: 'lst_abcdef123' } } as unknown as Request, response);
    const body = (response.json as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(body.verifications).toHaveLength(2);
    expect(body.approval.approved).toBe(false);
  });

  it('treats an unknown subject like one with no grants', async () => {
    queryReturning([]);
    const response = responseMock();
    await handler({ params: { subjectId: 'lst_unknown01' } } as unknown as Request, response);
    expect((response.json as ReturnType<typeof vi.fn>).mock.calls[0][0].verifications).toEqual([]);
  });
});

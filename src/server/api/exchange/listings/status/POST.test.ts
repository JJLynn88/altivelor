import type { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ select: vi.fn() }));
vi.mock('../../../../db/client.js', () => ({ db: { select: mocks.select } }));

import handler from './POST.js';

function responseMock() {
  return { status: vi.fn().mockReturnThis(), json: vi.fn(), setHeader: vi.fn() } as unknown as Response;
}

const day = 86_400_000;
const grant = (dimension: string) => ({
  dimension, scope: 'listing-representation', criteriaVersion: '2026.1',
  issuedAt: new Date(Date.now() - day), expiresAt: new Date(Date.now() + day), revokedAt: null,
  reviewerId: 'rev-secret', evidenceReference: 'private-evidence://secret',
});

function listingQuery(rows: unknown[]) {
  mocks.select.mockReturnValueOnce({
    from: vi.fn().mockReturnThis(), innerJoin: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(), limit: vi.fn().mockResolvedValue(rows),
  });
}
const grantsQuery = (rows: unknown[]) =>
  mocks.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue(rows) }) });

const body = { sellerId: 3, listingId: 8, sessionToken: 'seller-a-token' };

describe('seller listing status', () => {
  beforeEach(() => vi.clearAllMocks());

  it("denies another seller's listing or a wrong token without revealing it exists", async () => {
    listingQuery([]);
    const response = responseMock();
    await handler({ body } as unknown as Request, response);
    expect(response.status).toHaveBeenCalledWith(403);
    expect(mocks.select).toHaveBeenCalledTimes(1);
  });

  it('rejects malformed credentials before querying', async () => {
    const response = responseMock();
    await handler({ body: { ...body, sessionToken: '' } } as unknown as Request, response);
    expect(response.status).toHaveBeenCalledWith(403);
    expect(mocks.select).not.toHaveBeenCalled();
  });

  it('reports outstanding items and never leaks reviewer or evidence fields', async () => {
    listingQuery([{ status: 'pending_review', publicVerificationId: 'lst_0123456789abcdef01234567' }]);
    grantsQuery([grant('authority')]);
    const response = responseMock();
    await handler({ body } as unknown as Request, response);
    const result = (response.json as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(result).toMatchObject({ approved: false, outstanding: ['aircraft_identity'] });
    expect(JSON.stringify(result)).not.toMatch(/rev-secret|private-evidence/);
  });

  it('reports approval only when both facts are active', async () => {
    listingQuery([{ status: 'pending_review', publicVerificationId: 'lst_0123456789abcdef01234567' }]);
    grantsQuery([grant('authority'), grant('aircraft_identity')]);
    const response = responseMock();
    await handler({ body } as unknown as Request, response);
    expect((response.json as ReturnType<typeof vi.fn>).mock.calls[0][0]).toMatchObject({ approved: true, outstanding: [] });
  });
});

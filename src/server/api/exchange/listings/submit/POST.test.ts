import type { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ select: vi.fn(), update: vi.fn() }));
vi.mock('../../../../db/client.js', () => ({ db: { select: mocks.select, update: mocks.update } }));

import handler from './POST.js';

function responseMock() {
  return { status: vi.fn().mockReturnThis(), json: vi.fn() } as unknown as Response;
}

const row = {
  sellerRole: 'owner',
  authorityDocumentDescription: 'Registered owner; certificate of registration on file',
  manufacturer: 'Test Maker', model: 'Fixture 1', year: 2020, serialNumber: 'TEST-001',
  locationCountry: 'US', askingPrice: null, priceOnRequest: true, status: 'draft',
};

function selectReturning(rows: unknown[]) {
  const query = {
    from: vi.fn().mockReturnThis(),
    innerJoin: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue(rows),
  };
  mocks.select.mockReturnValue(query);
}

function updateSpy() {
  const set = vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) });
  mocks.update.mockReturnValue({ set });
  return set;
}

const valid = { sellerId: 4, listingId: 9, sessionToken: 'tok', attestAuthority: true };

describe('listing submit for review', () => {
  beforeEach(() => vi.clearAllMocks());

  it.each([
    ['missing token', { ...valid, sessionToken: '' }],
    ['non-numeric seller', { ...valid, sellerId: 'x' }],
    ['non-numeric listing', { ...valid, listingId: 0 }],
  ])('rejects %s without querying', async (_label, body) => {
    const response = responseMock();
    await handler({ body } as unknown as Request, response);
    expect(response.status).toHaveBeenCalledWith(403);
    expect(mocks.select).not.toHaveBeenCalled();
  });

  it("returns 403 for another seller's listing or a wrong token and never updates", async () => {
    selectReturning([]);
    const set = updateSpy();
    const response = responseMock();
    await handler({ body: valid } as unknown as Request, response);
    expect(response.status).toHaveBeenCalledWith(403);
    expect(set).not.toHaveBeenCalled();
  });

  it('lists missing items and does not change status without attestation', async () => {
    selectReturning([row]);
    const set = updateSpy();
    const response = responseMock();
    await handler({ body: { ...valid, attestAuthority: 'true' } } as unknown as Request, response);
    expect(response.status).toHaveBeenCalledWith(422);
    expect(JSON.stringify((response.json as ReturnType<typeof vi.fn>).mock.calls[0][0])).toContain('Attestation');
    expect(set).not.toHaveBeenCalled();
  });

  it('moves a ready draft to pending_review and never sets verification fields', async () => {
    selectReturning([row]);
    const set = updateSpy();
    const response = responseMock();
    await handler({ body: valid } as unknown as Request, response);
    expect(set).toHaveBeenCalledWith({ status: 'pending_review', publicVerificationId: expect.stringMatching(/^lst_[0-9a-f]{24}$/) });
    expect(JSON.stringify((response.json as ReturnType<typeof vi.fn>).mock.calls[0][0])).toContain('not verified or public');
  });
});

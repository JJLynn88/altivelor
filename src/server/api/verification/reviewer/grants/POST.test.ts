import type { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  select: vi.fn(), transaction: vi.fn(), reviewer: vi.fn(),
}));
vi.mock('../../../../db/client.js', () => ({ db: { select: mocks.select, transaction: mocks.transaction } }));
vi.mock('../../../../lib/reviewer-session.js', () => ({ getAuthenticatedReviewer: mocks.reviewer }));

import handler from './POST.js';

function responseMock() {
  return { status: vi.fn().mockReturnThis(), json: vi.fn() } as unknown as Response;
}

const subject = 'lst_0123456789abcdef01234567';
const valid = {
  subjectPublicId: subject, dimension: 'authority', scope: 'listing-representation',
  evidenceReference: 'private-evidence://case-1', validDays: 90,
};
const reviewer = { id: 'rev-1', email: 'reviewer@altivelor.test', roles: ['verification_reviewer'] };

function listingLookup(rows: unknown[]) {
  const query = {
    from: vi.fn().mockReturnThis(), innerJoin: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(), limit: vi.fn().mockResolvedValue(rows),
  };
  mocks.select.mockReturnValueOnce(query);
}

describe('reviewer grant issuance', () => {
  beforeEach(() => vi.clearAllMocks());

  it('rejects callers who are not signed-in reviewers before any query', async () => {
    mocks.reviewer.mockResolvedValue(null);
    const response = responseMock();
    await handler({ body: valid } as unknown as Request, response);
    expect(response.status).toHaveBeenCalledWith(403);
    expect(mocks.select).not.toHaveBeenCalled();
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it.each([
    ['guessable identifier', { subjectPublicId: 'lst_1' }],
    ['non-hex identifier', { subjectPublicId: 'lst_zzzzzzzzzzzzzzzzzzzzzzzz' }],
    ['validity beyond one year', { validDays: 400 }],
    ['fractional validity', { validDays: 1.5 }],
    ['blank scope', { scope: '  ' }],
  ])('rejects %s', async (_label, changes) => {
    mocks.reviewer.mockResolvedValue(reviewer);
    const response = responseMock();
    await handler({ body: { ...valid, ...changes } } as unknown as Request, response);
    expect(response.status).toHaveBeenCalledWith(400);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it('never allows funds verification to be issued through this endpoint', async () => {
    mocks.reviewer.mockResolvedValue(reviewer);
    listingLookup([{ status: 'pending_review', email: 'seller@example.test' }]);
    const response = responseMock();
    await handler({ body: { ...valid, dimension: 'funds_verified' } } as unknown as Request, response);
    expect(response.status).toHaveBeenCalledWith(400);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it('limits buyers to identity verification', async () => {
    mocks.reviewer.mockResolvedValue(reviewer);
    const buyer = 'byr_0123456789abcdef01234567';
    mocks.select.mockReturnValueOnce({ from: vi.fn().mockReturnThis(), where: vi.fn().mockReturnThis(), limit: vi.fn().mockResolvedValue([{ email: 'buyer@example.test' }]) });
    const response = responseMock();
    await handler({ body: { ...valid, subjectPublicId: buyer, dimension: 'aircraft_identity' } } as unknown as Request, response);
    expect(response.status).toHaveBeenCalledWith(400);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it('issues seller identity without computing a listing approval', async () => {
    mocks.reviewer.mockResolvedValue(reviewer);
    const seller = 'slr_0123456789abcdef01234567';
    mocks.select.mockReturnValueOnce({ from: vi.fn().mockReturnThis(), where: vi.fn().mockReturnThis(), limit: vi.fn().mockResolvedValue([{ email: 'seller@example.test' }]) });
    const inserted: unknown[] = [];
    const tx = { insert: vi.fn(() => ({ values: vi.fn((values: unknown) => { inserted.push(values); }) })) };
    mocks.transaction.mockImplementation(async (callback) => callback(tx));
    const response = responseMock();
    await handler({ body: { ...valid, subjectPublicId: seller, dimension: 'identity' } } as unknown as Request, response);
    expect(response.status).toHaveBeenCalledWith(201);
    expect(inserted[0]).toMatchObject({ subjectType: 'seller', dimension: 'identity' });
    expect(response.json).toHaveBeenCalledWith({ ok: true });
  });

  it('does not issue for a listing that is not in review', async () => {
    mocks.reviewer.mockResolvedValue(reviewer);
    listingLookup([{ status: 'draft', email: 'seller@example.test' }]);
    const response = responseMock();
    await handler({ body: valid } as unknown as Request, response);
    expect(response.status).toHaveBeenCalledWith(404);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it('blocks a reviewer approving their own listing and requires evidence', async () => {
    mocks.reviewer.mockResolvedValue(reviewer);
    listingLookup([{ status: 'pending_review', email: 'Reviewer@Altivelor.test' }]);
    const own = responseMock();
    await handler({ body: valid } as unknown as Request, own);
    expect(own.status).toHaveBeenCalledWith(403);

    listingLookup([{ status: 'pending_review', email: 'seller@example.test' }]);
    const noEvidence = responseMock();
    await handler({ body: { ...valid, evidenceReference: '' } } as unknown as Request, noEvidence);
    expect(noEvidence.status).toHaveBeenCalledWith(403);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it('ignores a client-supplied payment link and writes grant plus audit atomically', async () => {
    mocks.reviewer.mockResolvedValue(reviewer);
    listingLookup([{ status: 'pending_review', email: 'seller@example.test' }]);
    const inserted: unknown[] = [];
    const tx = { insert: vi.fn(() => ({ values: vi.fn((values: unknown) => { inserted.push(values); }) })) };
    mocks.transaction.mockImplementation(async (callback) => callback(tx));
    mocks.select.mockReturnValueOnce({ from: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue([]) }) });

    const response = responseMock();
    await handler({ body: { ...valid, paymentLinked: false, reviewerId: 'someone-else' } } as unknown as Request, response);

    expect(response.status).toHaveBeenCalledWith(201);
    expect(inserted[0]).toMatchObject({ reviewerId: 'rev-1', subjectPublicId: subject, dimension: 'authority', criteriaVersion: '2026.1' });
    expect(inserted[1]).toMatchObject({ actorUserId: 'rev-1', action: 'verification.grant.issued', entityId: subject });
    expect(JSON.stringify(inserted[1])).not.toContain('private-evidence');
    expect((response.json as ReturnType<typeof vi.fn>).mock.calls[0][0]).toMatchObject({ approved: false, missing: ['authority', 'aircraft_identity'] });
  });
});

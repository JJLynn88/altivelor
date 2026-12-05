import type { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ transaction: vi.fn(), reviewer: vi.fn() }));
vi.mock('../../../../../db/client.js', () => ({ db: { transaction: mocks.transaction } }));
vi.mock('../../../../../lib/reviewer-session.js', () => ({ getAuthenticatedReviewer: mocks.reviewer }));

import handler from './POST.js';

function responseMock() {
  return { status: vi.fn().mockReturnThis(), json: vi.fn() } as unknown as Response;
}

describe('reviewer grant revocation', () => {
  beforeEach(() => vi.clearAllMocks());

  it('requires a reviewer', async () => {
    mocks.reviewer.mockResolvedValue(null);
    const response = responseMock();
    await handler({ body: { grantId: 1, reason: 'Authority document withdrawn' } } as unknown as Request, response);
    expect(response.status).toHaveBeenCalledWith(403);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it.each([
    ['no reason', { grantId: 1, reason: '' }],
    ['short reason', { grantId: 1, reason: 'bad' }],
    ['bad id', { grantId: 'x', reason: 'Authority document withdrawn' }],
  ])('rejects %s', async (_label, body) => {
    mocks.reviewer.mockResolvedValue({ id: 'rev-1', email: 'r@altivelor.test', roles: ['verification_reviewer'] });
    const response = responseMock();
    await handler({ body } as unknown as Request, response);
    expect(response.status).toHaveBeenCalledWith(400);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it('returns 404 when the grant is missing or already revoked', async () => {
    mocks.reviewer.mockResolvedValue({ id: 'rev-1', email: 'r@altivelor.test', roles: ['verification_reviewer'] });
    mocks.transaction.mockResolvedValue(false);
    const response = responseMock();
    await handler({ body: { grantId: 7, reason: 'Authority document withdrawn' } } as unknown as Request, response);
    expect(response.status).toHaveBeenCalledWith(404);
  });

  it('revokes and audits within one transaction', async () => {
    mocks.reviewer.mockResolvedValue({ id: 'rev-1', email: 'r@altivelor.test', roles: ['verification_reviewer'] });
    const set = vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) });
    const audit = vi.fn();
    const tx = {
      select: vi.fn(() => ({ from: vi.fn().mockReturnThis(), where: vi.fn().mockReturnThis(), limit: vi.fn().mockResolvedValue([{ subjectPublicId: 'lst_0123456789abcdef01234567', dimension: 'authority' }]) })),
      update: vi.fn(() => ({ set })),
      insert: vi.fn(() => ({ values: audit })),
    };
    mocks.transaction.mockImplementation(async (callback) => callback(tx));

    const response = responseMock();
    await handler({ body: { grantId: 7, reason: 'Authority document withdrawn' } } as unknown as Request, response);

    expect(set).toHaveBeenCalledWith(expect.objectContaining({ revocationReason: 'Authority document withdrawn' }));
    expect(audit).toHaveBeenCalledWith(expect.objectContaining({ action: 'verification.grant.revoked', actorUserId: 'rev-1' }));
    expect(response.json).toHaveBeenCalledWith({ ok: true });
  });
});

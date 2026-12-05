import type { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ testConnection: vi.fn() }));
vi.mock('../../db/client.js', () => ({ testConnection: mocks.testConnection }));

import handler from './GET.js';

describe('health endpoint', () => {
  beforeEach(() => vi.clearAllMocks());

  it('reports the database as connected when the connection check succeeds', async () => {
    mocks.testConnection.mockResolvedValue(true);
    const response = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    } as unknown as Response;

    await handler({} as Request, response);

    expect(response.status).toHaveBeenCalledWith(200);
    expect(response.json).toHaveBeenCalledWith(expect.objectContaining({
      status: 'ok',
      database: 'connected',
    }));
  });

  it('returns service unavailable when the database cannot be reached', async () => {
    mocks.testConnection.mockResolvedValue(false);
    const response = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    } as unknown as Response;

    await handler({} as Request, response);

    expect(response.status).toHaveBeenCalledWith(503);
    expect(response.json).toHaveBeenCalledWith(expect.objectContaining({
      status: 'unavailable',
      database: 'unavailable',
    }));
  });
});

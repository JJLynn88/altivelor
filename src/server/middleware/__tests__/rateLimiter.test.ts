import express from 'express';
import type { Server } from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { authRateLimit, isSessionRead, sessionReadRateLimit } from '../rateLimiter';

describe('isSessionRead', () => {
  it('matches only the GET session lookup', () => {
    expect(isSessionRead({ method: 'GET', path: '/api/auth/get-session' })).toBe(true);
    expect(isSessionRead({ method: 'POST', path: '/api/auth/get-session' })).toBe(false);
    expect(isSessionRead({ method: 'POST', path: '/api/auth/sign-in/email' })).toBe(false);
    expect(isSessionRead({ method: 'GET', path: '/api/auth/get-session/extra' })).toBe(false);
  });
});

describe('auth rate limits over HTTP', () => {
  let server: Server;
  let base = '';

  beforeAll(async () => {
    const app = express();
    app.get('/api/auth/:action', sessionReadRateLimit, authRateLimit, (_req, res) => res.json({ ok: true }));
    app.post('/api/auth/:action/:detail', authRateLimit, (_req, res) => res.json({ ok: true }));
    await new Promise<void>((resolve) => { server = app.listen(0, '127.0.0.1', () => resolve()); });
    const address = server.address();
    base = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`;
  });

  afterAll(() => new Promise<void>((resolve) => { server.close(() => resolve()); }));

  it('keeps answering session reads well past the 10-attempt sign-in limit', async () => {
    for (let i = 0; i < 25; i += 1) {
      const response = await fetch(`${base}/api/auth/get-session`);
      expect(response.status).toBe(200);
    }
  });

  it('still blocks the eleventh credential attempt', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 11; i += 1) {
      statuses.push((await fetch(`${base}/api/auth/sign-in/email`, { method: 'POST' })).status);
    }
    expect(statuses.slice(0, 10).every((status) => status === 200)).toBe(true);
    expect(statuses[10]).toBe(429);
  });
});

// @vitest-environment node
/**
 * The built server mounts createMediaAssetsMiddleware so /airo-assets/* resolves outside the Vite dev
 * server. These tests pin the behavior the browser depends on: local uploads and manifest slots are
 * served, missing files answer 404 instead of falling through to the SPA shell, and path traversal
 * is refused.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import express from 'express';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { createMediaAssetsMiddleware } from '../../../../export-plugins/media-assets-plugin';

const PNG_BYTES = Buffer.from('89504e470d0a1a0a', 'hex');

let root: string;
let server: Server;
let baseUrl: string;

beforeAll(async () => {
  root = mkdtempSync(path.join(tmpdir(), 'altivelor-media-'));
  mkdirSync(path.join(root, 'public', 'assets', 'uploads'), { recursive: true });
  writeFileSync(path.join(root, 'public', 'assets', 'uploads', 'cabin.png'), PNG_BYTES);
  writeFileSync(
    path.join(root, 'airo-media.json'),
    JSON.stringify({
      'showroom/local-slot': { currentUrl: '/airo-assets/uploads/cabin.png' },
      'showroom/missing-slot': { currentUrl: '/airo-assets/uploads/not-there.png' },
      'showroom/blocked-host': { currentUrl: 'https://example.invalid/image.png' },
    }),
  );

  const app = express();
  app.use(createMediaAssetsMiddleware(() => root));
  app.use((_req, res) => res.status(204).send('fell-through'));
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => resolve());
  });
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
  rmSync(root, { recursive: true, force: true });
});

describe('createMediaAssetsMiddleware', () => {
  it('serves an uploaded file with its content type', async () => {
    const response = await fetch(`${baseUrl}/airo-assets/uploads/cabin.png`);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/png');
    expect(Buffer.from(await response.arrayBuffer()).equals(PNG_BYTES)).toBe(true);
  });

  it('answers 404 for a missing upload rather than falling through to the app shell', async () => {
    const response = await fetch(`${baseUrl}/airo-assets/uploads/not-there.png`);
    expect(response.status).toBe(404);
  });

  it('resolves a manifest slot that points at a local upload', async () => {
    const response = await fetch(`${baseUrl}/airo-assets/images/showroom/local-slot`);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/png');
  });

  it('answers 404 when a slot points at an upload that does not exist', async () => {
    const response = await fetch(`${baseUrl}/airo-assets/images/showroom/missing-slot`);
    expect(response.status).toBe(404);
  });

  it('answers 404 for an unknown slot', async () => {
    const response = await fetch(`${baseUrl}/airo-assets/images/showroom/unknown-slot`);
    expect(response.status).toBe(404);
  });

  it('refuses redirects to hosts outside the allow list', async () => {
    const response = await fetch(`${baseUrl}/airo-assets/images/showroom/blocked-host`, { redirect: 'manual' });
    expect(response.status).toBe(500);
  });

  it('does not serve files outside the upload directories', async () => {
    writeFileSync(path.join(root, 'secret.txt'), 'top secret');
    const response = await fetch(`${baseUrl}/airo-assets/uploads/..%2F..%2F..%2Fsecret.txt`);
    expect(response.status).toBe(404);
  });

  it('leaves unrelated paths to the rest of the app', async () => {
    const response = await fetch(`${baseUrl}/aircraft-exchange`);
    expect(response.status).toBe(204);
  });
});

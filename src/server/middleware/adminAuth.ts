/**
 * Admin endpoint authentication middleware.
 *
 * Admin routes (/api/admin/*) are protected by a shared secret passed in the
 * X-Admin-Key header.  The secret is read from the ADMIN_API_KEY environment
 * variable / platform secret.  If the secret is not configured the middleware
 * rejects all requests — admin endpoints are disabled by default.
 *
 * This is a defence-in-depth measure for the migration and seed endpoints.
 * These endpoints should be called only from a trusted deployment pipeline or
 * by an authorised administrator, never from the public internet.
 *
 * Usage:
 *   import { requireAdminKey } from './middleware/adminAuth.js';
 *   app.post('/api/admin/migrate-*', requireAdminKey, handler);
 */

import type { Request, Response, NextFunction } from 'express';
import { getSecret } from '#airo/secrets';
import { timingSafeEqual } from 'crypto';

/**
 * Returns the configured admin key, or null if not set.
 * Reads at request time so the secret is always current.
 */
function getAdminKey(): string | null {
  try {
    const raw = getSecret('ADMIN_API_KEY');
    const key = typeof raw === 'string' ? raw : String(raw ?? '');
    return key && key.trim().length >= 32 ? key.trim() : null;
  } catch {
    return null;
  }
}

/**
 * Middleware: require a valid X-Admin-Key header.
 * Rejects with 403 if the key is missing, not configured, or incorrect.
 * Uses timing-safe comparison to prevent timing attacks.
 */
export function requireAdminKey(req: Request, res: Response, next: NextFunction): void {
  const configuredKey = getAdminKey();

  if (!configuredKey) {
    // Admin key not configured — admin endpoints are disabled
    res.status(403).json({
      error: 'Admin endpoints are disabled',
      detail: 'ADMIN_API_KEY secret is not configured or is too short (minimum 32 characters)',
    });
    return;
  }

  const providedKey = req.headers['x-admin-key'];
  if (!providedKey || typeof providedKey !== 'string') {
    res.status(403).json({ error: 'Missing X-Admin-Key header' });
    return;
  }

  // Timing-safe comparison
  const configBuf = Buffer.from(configuredKey, 'utf8');
  const providedBuf = Buffer.from(providedKey, 'utf8');

  if (
    configBuf.length !== providedBuf.length ||
    !timingSafeEqual(configBuf, providedBuf)
  ) {
    res.status(403).json({ error: 'Invalid admin key' });
    return;
  }

  next();
}

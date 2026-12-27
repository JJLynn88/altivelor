/**
 * Rate limiting middleware for public submission endpoints.
 *
 * Uses express-rate-limit (pure-JS, no native addons, Alpine-compatible).
 * The default store is in-memory, which is sufficient for a single-process
 * deployment.  For multi-process or distributed deployments, replace the
 * store with a Redis-backed implementation.
 *
 * IMPORTANT: In-memory rate limiting does NOT provide distributed protection
 * across multiple server instances.  This implementation is appropriate for
 * the current single-process deployment.  Document this limitation clearly.
 *
 * Limits defined here are conservative starting points.  Adjust based on
 * observed legitimate traffic patterns after launch.
 */

import rateLimit from 'express-rate-limit';

/**
 * Strict limit for authentication endpoints.
 * 10 attempts per 15 minutes per IP.
 */
export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again in 15 minutes.' },
  skipSuccessfulRequests: false,
  // Session reads run on every page load. Counting them here locks a signed-in visitor out
  // (and shows them as signed out) after about ten page views; sessionReadRateLimit covers them.
  skip: (req) => isSessionRead(req),
  // Suppress ERR_ERL_PERMISSIVE_TRUST_PROXY — trust proxy is set to 1 (safe).
  validate: { trustProxy: false },
});

/** True for the read-only session lookup the client makes on page load, not a credential attempt. */
export function isSessionRead(req: { method: string; path: string }): boolean {
  return req.method === 'GET' && req.path === '/api/auth/get-session';
}

/** Generous cap for session reads: they carry no password, so only abuse-level volume is limited. */
export const sessionReadRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please slow down.' },
  validate: { trustProxy: false },
});

/**
 * Moderate limit for registration and submission endpoints.
 * 20 requests per hour per IP.
 */
export const submissionRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many submissions from this IP. Please try again later.' },
  validate: { trustProxy: false },
});

/**
 * Generous limit for inquiry endpoints.
 * 30 requests per hour per IP.
 */
export const inquiryRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many inquiry submissions. Please try again later.' },
  validate: { trustProxy: false },
});

/**
 * Strict limit for photo upload endpoint.
 * 5 uploads per hour per IP (each upload can contain up to 10 photos).
 */
export const uploadRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many upload requests. Please try again later.' },
  validate: { trustProxy: false },
});

/**
 * General API rate limit for all other public endpoints.
 * 100 requests per 15 minutes per IP.
 */
export const generalRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please slow down.' },
  validate: { trustProxy: false },
});

/** Document uploads into an authenticated transaction room (a room needs about seven documents plus replacements). */
export const roomUploadRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many document uploads. Please try again later.' },
  validate: { trustProxy: false },
});

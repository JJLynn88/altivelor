/**
 * POST /api/admin/media/upload
 * Directive 016 P2 — Staged media upload with persistent DB record.
 *
 * Accepts JSON body:
 *   { slot: string, mimeType: string, dataBase64: string,
 *     aircraftId: string, zone: string, mediaCategory: string,
 *     originalSourceUrl?: string, copyrightHolder?: string,
 *     usageRights?: string, confirmedModel?: string,
 *     modelVerified?: boolean, verificationNote?: string }
 *
 * Requires X-Admin-Key header (enforced by adminAuth middleware in entry.ts).
 *
 * Files are saved to /private/media-staging/ — NOT publicly accessible.
 * They become public only after POST /api/admin/media/approve.
 */

import type { Request, Response } from 'express';
import path from 'path';
import fs from 'fs/promises';
import { db } from '../../../../db/client.js';
import { mediaAssets, mediaApprovalHistory } from '../../../../db/schema.js';

// ─── Magic byte validation ────────────────────────────────────────────────────
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

function validateMagicBytes(buffer: Buffer, mimetype: string): boolean {
  if (mimetype === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimetype === 'image/png') {
    return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  }
  if (mimetype === 'image/webp') {
    return buffer.slice(0, 4).toString('ascii') === 'RIFF' && buffer.slice(8, 12).toString('ascii') === 'WEBP';
  }
  return false;
}

// ─── Handler ──────────────────────────────────────────────────────────────────
export default async function handler(req: Request, res: Response): Promise<void> {
  const {
    slot, mimeType, dataBase64,
    aircraftId, zone, mediaCategory,
    originalSourceUrl, copyrightHolder, usageRights,
    confirmedModel, modelVerified, verificationNote,
  } = req.body as {
    slot?: string;
    mimeType?: string;
    dataBase64?: string;
    aircraftId?: string;
    zone?: string;
    mediaCategory?: string;
    originalSourceUrl?: string;
    copyrightHolder?: string;
    usageRights?: string;
    confirmedModel?: string;
    modelVerified?: boolean;
    verificationNote?: string;
  };

  if (!slot || !mimeType || !dataBase64 || !aircraftId || !zone || !mediaCategory) {
    res.status(400).json({ error: 'slot, mimeType, dataBase64, aircraftId, zone and mediaCategory are required.' });
    return;
  }

  if (!ALLOWED_MIME.has(mimeType)) {
    res.status(400).json({ error: 'Only image/jpeg, image/png and image/webp are accepted.' });
    return;
  }

  // Validate slot path — no traversal
  if (!/^[a-z0-9/_-]+$/.test(slot)) {
    res.status(400).json({ error: 'Invalid slot path.' });
    return;
  }

  // Decode base64
  let buffer: Buffer;
  try {
    buffer = Buffer.from(dataBase64, 'base64');
  } catch {
    res.status(400).json({ error: 'Invalid base64 data.' });
    return;
  }

  if (buffer.length === 0) {
    res.status(400).json({ error: 'Empty file.' });
    return;
  }

  if (buffer.length > 20 * 1024 * 1024) {
    res.status(400).json({ error: 'File exceeds 20 MB limit.' });
    return;
  }

  // Magic byte check
  if (!validateMagicBytes(buffer, mimeType)) {
    res.status(400).json({ error: 'File content does not match declared MIME type.' });
    return;
  }

  // Save to staging (private — not publicly accessible)
  const ext = mimeType === 'image/jpeg' ? '.jpg' : mimeType === 'image/png' ? '.png' : '.webp';
  const safeSlug = slot.replace(/\//g, '-');
  const timestamp = Date.now();
  const filename = `${safeSlug}-${timestamp}${ext}`;
  const stagingDir = `/private/media-staging/${aircraftId}`;
  const stagingPath = path.join(stagingDir, filename);

  await fs.mkdir(stagingDir, { recursive: true });
  await fs.writeFile(stagingPath, buffer);

  // Create DB record
  const validCategories = ['exterior', 'cabin', 'flight-deck', 'galley', 'lavatory', 'baggage', 'floor-plan', 'other'] as const;
  const safeCategory = validCategories.includes(mediaCategory as typeof validCategories[number])
    ? (mediaCategory as typeof validCategories[number])
    : 'other';

  const [result] = await db.insert(mediaAssets).values({
    aircraftId,
    aircraftModel: aircraftId, // will be updated by admin if needed
    zone,
    slot,
    mediaCategory: safeCategory,
    originalSourceUrl: originalSourceUrl ?? null,
    copyrightHolder: copyrightHolder ?? null,
    usageRights: usageRights ?? null,
    confirmedModel: confirmedModel ?? null,
    modelVerified: modelVerified ?? false,
    verificationNote: verificationNote ?? null,
    stagingPath,
    approvedPath: null,
    mimeType,
    fileSizeBytes: buffer.length,
    approvalStatus: 'pending-review',
    submittedBy: 'admin',
  });

  const assetId = (result as { insertId: number }).insertId;

  // Record history
  await db.insert(mediaApprovalHistory).values({
    assetId,
    action: 'submitted',
    performedBy: 'admin',
    note: `Staged upload for slot ${slot}`,
  });

  res.status(201).json({
    ok: true,
    assetId,
    slot,
    stagingPath,
    status: 'pending-review',
    message: 'Asset staged for review. Call POST /api/admin/media/approve to publish.',
    size: buffer.length,
    mimeType,
  });
}

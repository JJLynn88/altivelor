import type { Request, Response } from 'express';
import { promises as fs } from 'fs';
import path from 'path';
import { db } from '../../../../db/client.js';
import { exchangeListings, exchangeSellers } from '../../../../db/schema.js';
import { eq } from 'drizzle-orm';
import { randomBytes } from 'crypto';
import {
  validateBase64Image,
  sanitiseFilename,
} from '../../../../middleware/photoValidation.js';

const UPLOAD_DIR = '/shared-storage/public/assets/exchange-photos';
const MAX_PHOTOS = 10;
const MAX_PAYLOAD_BYTES = 100 * 1024 * 1024; // 100 MB total payload guard

interface PhotoInput {
  filename: string;
  data: string; // base64, no data URI prefix
  mimeType: string; // client-supplied; we validate against magic bytes
}

export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    const body = req.body as Record<string, unknown>;
    const listingId = Number(body.listingId);
    const sessionToken = body.sessionToken ? String(body.sessionToken) : '';
    const photos = body.photos as PhotoInput[] | undefined;

    if (!listingId || !sessionToken || !photos || !Array.isArray(photos)) {
      res.status(400).json({ error: 'Missing required fields: listingId, sessionToken, photos' });
      return;
    }

    if (photos.length > MAX_PHOTOS) {
      res.status(400).json({ error: `Maximum ${MAX_PHOTOS} photos allowed per listing` });
      return;
    }

    // Rough payload size guard before processing individual files
    const rawBodySize = JSON.stringify(body).length;
    if (rawBodySize > MAX_PAYLOAD_BYTES) {
      res.status(413).json({ error: 'Payload too large' });
      return;
    }

    // Verify listing exists and the session token belongs to the seller who owns it
    const ownershipRows = await db
      .select({ listingId: exchangeListings.id, sellerId: exchangeSellers.id })
      .from(exchangeListings)
      .innerJoin(exchangeSellers, eq(exchangeListings.sellerId, exchangeSellers.id))
      .where(eq(exchangeListings.id, listingId))
      .limit(1);

    const sellerRows = await db
      .select({ id: exchangeSellers.id })
      .from(exchangeSellers)
      .innerJoin(exchangeListings, eq(exchangeListings.sellerId, exchangeSellers.id))
      .where(eq(exchangeSellers.sessionToken, sessionToken))
      .limit(1);

    const listingBelongsToSeller =
      ownershipRows.length > 0 &&
      sellerRows.length > 0 &&
      sellerRows.some((r) => r.id === ownershipRows[0].sellerId);

    if (!listingBelongsToSeller) {
      res.status(403).json({ error: 'Invalid listing or session token' });
      return;
    }

    await fs.mkdir(UPLOAD_DIR, { recursive: true });

    const savedUrls: string[] = [];

    for (const photo of photos) {
      if (!photo.data || !photo.filename) {
        continue;
      }

      // Validate using magic bytes — do NOT trust client-supplied mimeType
      const validation = validateBase64Image(photo.data);
      if (!validation.valid || !validation.detectedFormat) {
        res.status(400).json({
          error: `Invalid image file "${photo.filename}": ${validation.error ?? 'Unsupported format'}`,
        });
        return;
      }

      // Generate safe filename from detected format (not client-supplied extension)
      const prefix = `listing-${listingId}-${randomBytes(8).toString('hex')}`;
      const safeName = sanitiseFilename(photo.filename, validation.detectedFormat, prefix);

      // Prevent path traversal: ensure the resolved path stays within UPLOAD_DIR
      const filePath = path.resolve(UPLOAD_DIR, safeName);
      if (!filePath.startsWith(path.resolve(UPLOAD_DIR))) {
        res.status(400).json({ error: 'Invalid filename' });
        return;
      }

      const buffer = Buffer.from(photo.data.replace(/^data:[^;]+;base64,/, ''), 'base64');
      await fs.writeFile(filePath, buffer);
      savedUrls.push(`/airo-assets/uploads/exchange-photos/${safeName}`);
    }

    res.status(201).json({
      ok: true,
      listingId,
      photoCount: savedUrls.length,
      urls: savedUrls,
      message: `${savedUrls.length} photo(s) uploaded successfully.`,
    });
  } catch (err) {
    console.error('Exchange listing photos POST error:', err);
    res.status(500).json({ error: 'Photo upload failed', message: String(err) });
  }
}

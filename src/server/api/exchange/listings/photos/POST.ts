import type { NextFunction, Request, Response } from 'express';
import { and, eq } from 'drizzle-orm';
import { db } from '../../../../db/client.js';
import { exchangeListings, exchangeSellers } from '../../../../db/schema.js';
import { sanitiseFilename, validateBase64Image } from '../../../../middleware/photoValidation.js';
import { getReviewPhotoDirectory, storeReviewPhotos } from './private-storage.js';

const MAX_PHOTOS = 10;
const MAX_DECODED_BYTES = 10 * 1024 * 1024;
const MAX_ENCODED_BYTES = Math.ceil(MAX_DECODED_BYTES / 3) * 4 + MAX_PHOTOS * 4;

export function requirePrivateListingMedia(req: Request, res: Response, next: NextFunction): void {
  res.setHeader('Cache-Control', 'no-store');
  const actor = req.get('X-Review-Identity');
  if (process.env.PRIVATE_VIEWING_STAGE !== 'enabled' || !actor || actor.length > 128 || req.get('Sec-Fetch-Site') === 'cross-site') {
    res.status(403).json({ error: 'Private review access is required to upload listing media.' });
    return;
  }
  next();
}

export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const listingId = Number(body.listingId);
    const sessionToken = typeof body.sessionToken === 'string' ? body.sessionToken : '';
    const photos: unknown = body.photos;
    if (!Number.isSafeInteger(listingId) || listingId <= 0 || !sessionToken
      || !Array.isArray(photos) || photos.length === 0 || photos.length > MAX_PHOTOS) {
      res.status(400).json({ error: 'Provide listing credentials and one to ten photos.' });
      return;
    }
    if (body.attestMediaRights !== true) {
      res.status(400).json({ error: 'Confirm you have permission to share the photos for review.' });
      return;
    }

    const [listing] = await db.select({ status: exchangeListings.status })
      .from(exchangeListings)
      .innerJoin(exchangeSellers, eq(exchangeListings.sellerId, exchangeSellers.id))
      .where(and(eq(exchangeListings.id, listingId), eq(exchangeSellers.sessionToken, sessionToken)))
      .limit(1);

    if (!listing) {
      res.status(403).json({ error: 'Invalid listing or session token.' });
      return;
    }
    if (listing.status !== 'draft') {
      res.status(409).json({ error: 'Media can be added while the listing is a draft.' });
      return;
    }
    const validated: Array<{ filename: string; content: Buffer }> = [];
    let encodedBytes = 0;
    let decodedBytes = 0;
    for (const [index, photo] of photos.entries()) {
      if (typeof photo?.data !== 'string' || typeof photo?.filename !== 'string' || !photo.filename.trim()) {
        res.status(400).json({ error: `Photo ${index + 1} is missing its file contents.` });
        return;
      }
      encodedBytes += photo.data.length;
      if (encodedBytes > MAX_ENCODED_BYTES) {
        res.status(413).json({ error: 'Total photo upload is too large.' });
        return;
      }

      const validation = validateBase64Image(photo.data);
      if (!validation.valid || !validation.detectedFormat) {
        res.status(400).json({ error: `Photo ${index + 1}: ${validation.error ?? 'Unsupported format'}` });
        return;
      }
      const content = Buffer.from(photo.data.replace(/^data:[^;]+;base64,/, ''), 'base64');
      decodedBytes += content.byteLength;
      if (decodedBytes > MAX_DECODED_BYTES) {
        res.status(413).json({ error: 'Total photo upload cannot exceed 10 MB.' });
        return;
      }
      validated.push({
        filename: sanitiseFilename('photo', validation.detectedFormat, String(index + 1)),
        content,
      });
    }

    await storeReviewPhotos(await getReviewPhotoDirectory(), listingId, validated);
    res.status(201).json({ ok: true, listingId, photoCount: validated.length });
  } catch {
    res.status(500).json({ error: 'The photo batch could not be saved. Retry while the listing is still a draft.' });
  }
}

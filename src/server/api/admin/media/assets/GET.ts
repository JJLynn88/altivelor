import type { Request, Response } from 'express';
import { db } from '../../../../db/client.js';
import { mediaAssets } from '../../../../db/schema.js';
import { eq, and, desc } from 'drizzle-orm';

/**
 * GET /api/admin/media/assets
 *
 * Returns all media asset records with optional filters.
 * Query params: aircraftId, approvalStatus, zone
 * Protected by requireAdminKey middleware.
 */
export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    const { aircraftId, approvalStatus, zone } = req.query as Record<string, string | undefined>;

    const conditions = [];
    if (aircraftId) conditions.push(eq(mediaAssets.aircraftId, aircraftId));
    if (approvalStatus) conditions.push(eq(mediaAssets.approvalStatus, approvalStatus as 'draft' | 'pending-review' | 'approved' | 'rejected' | 'withdrawn'));
    if (zone) conditions.push(eq(mediaAssets.zone, zone));

    const rows = await db
      .select()
      .from(mediaAssets)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(mediaAssets.createdAt));

    res.json({ assets: rows, total: rows.length });
  } catch (err) {
    console.error('[media/assets GET] error:', err);
    res.status(500).json({ error: 'Failed to fetch media assets' });
  }
}

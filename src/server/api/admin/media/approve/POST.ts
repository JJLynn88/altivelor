import type { Request, Response } from 'express';
import { db } from '../../../../db/client.js';
import { mediaAssets, mediaApprovalHistory } from '../../../../db/schema.js';
import { eq } from 'drizzle-orm';
import { promises as fs } from 'node:fs';
import { dirname } from 'node:path';

/**
 * POST /api/admin/media/approve
 *
 * Approves a staged media asset:
 * 1. Moves file from /private/media-staging/ to /shared-storage/public/assets/media-approved/
 * 2. Updates approval_status to 'approved' in DB
 * 3. Records approval history
 *
 * Body: { assetId: number, approvedBy: string, note?: string }
 * Protected by requireAdminKey middleware.
 */
export default async function handler(req: Request, res: Response): Promise<void> {
  const { assetId, approvedBy, note } = req.body as { assetId?: number; approvedBy?: string; note?: string };

  if (!assetId || !approvedBy) {
    res.status(400).json({ error: 'assetId and approvedBy are required' });
    return;
  }

  try {
    const [asset] = await db.select().from(mediaAssets).where(eq(mediaAssets.id, assetId));
    if (!asset) {
      res.status(404).json({ error: 'Asset not found' });
      return;
    }
    if (asset.approvalStatus === 'approved') {
      res.status(409).json({ error: 'Asset is already approved' });
      return;
    }

    let approvedPath = asset.approvedPath;

    // Move file from staging to approved storage if a staging path exists
    if (asset.stagingPath) {
      const filename = asset.stagingPath.split('/').pop() ?? `asset-${assetId}`;
      approvedPath = `/shared-storage/public/assets/media-approved/${asset.aircraftId}/${filename}`;
      await fs.mkdir(dirname(approvedPath), { recursive: true });
      await fs.rename(asset.stagingPath, approvedPath);
    }

    // Update DB record
    await db.update(mediaAssets)
      .set({
        approvalStatus: 'approved',
        approvedBy,
        approvedAt: new Date(),
        approvedPath: approvedPath ?? null,
        updatedAt: new Date(),
      })
      .where(eq(mediaAssets.id, assetId));

    // Record history
    await db.insert(mediaApprovalHistory).values({
      assetId,
      action: 'approved',
      performedBy: approvedBy,
      note: note ?? null,
    });

    res.json({ ok: true, assetId, approvedPath });
  } catch (err) {
    console.error('[media/approve POST] error:', err);
    res.status(500).json({ error: 'Approval failed', detail: String(err) });
  }
}

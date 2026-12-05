import type { Request, Response } from 'express';
import { db } from '../../../../db/client.js';
import { mediaAssets, mediaApprovalHistory } from '../../../../db/schema.js';
import { eq } from 'drizzle-orm';

/**
 * POST /api/admin/media/reject
 *
 * Rejects a media asset and records the reason.
 * Does NOT delete the staging file — it remains for audit purposes.
 *
 * Body: { assetId: number, rejectedBy: string, reason: string }
 * Protected by requireAdminKey middleware.
 */
export default async function handler(req: Request, res: Response): Promise<void> {
  const { assetId, rejectedBy, reason } = req.body as { assetId?: number; rejectedBy?: string; reason?: string };

  if (!assetId || !rejectedBy || !reason) {
    res.status(400).json({ error: 'assetId, rejectedBy and reason are required' });
    return;
  }

  try {
    const [asset] = await db.select().from(mediaAssets).where(eq(mediaAssets.id, assetId));
    if (!asset) {
      res.status(404).json({ error: 'Asset not found' });
      return;
    }

    await db.update(mediaAssets)
      .set({
        approvalStatus: 'rejected',
        rejectedBy,
        rejectedAt: new Date(),
        rejectionReason: reason,
        updatedAt: new Date(),
      })
      .where(eq(mediaAssets.id, assetId));

    await db.insert(mediaApprovalHistory).values({
      assetId,
      action: 'rejected',
      performedBy: rejectedBy,
      note: reason,
    });

    res.json({ ok: true, assetId });
  } catch (err) {
    console.error('[media/reject POST] error:', err);
    res.status(500).json({ error: 'Rejection failed', detail: String(err) });
  }
}

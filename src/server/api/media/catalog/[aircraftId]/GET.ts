import type { Request, Response } from 'express';
import { and, eq } from 'drizzle-orm';
import { db } from '../../../../db/client.js';
import { mediaAssets } from '../../../../db/schema.js';
import { resolveDatabaseMedia } from '../../../../lib/media-rights-resolver.js';

export default async function handler(req: Request, res: Response): Promise<void> {
  const aircraftId = typeof req.params.aircraftId === 'string' ? req.params.aircraftId : '';
  const model = typeof req.query.model === 'string' ? req.query.model.trim() : '';
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const territory = typeof req.query.territory === 'string' ? req.query.territory.trim() : 'global';

  if (!aircraftId || !model || !category) {
    res.status(400).json({ error: 'model and category are required' });
    return;
  }

  try {
    const rows = await db
      .select()
      .from(mediaAssets)
      .where(and(eq(mediaAssets.aircraftId, aircraftId), eq(mediaAssets.approvalStatus, 'approved')));

    const media = resolveDatabaseMedia(
      rows.map((row) => ({
        aircraftId: row.aircraftId,
        aircraftModel: row.aircraftModel,
        zone: row.zone,
        mediaCategory: row.mediaCategory,
        approvedPath: row.approvedPath,
        approvalStatus: row.approvalStatus,
        publicationRightsStatus: row.publicationRightsStatus,
        publicationScope: row.publicationScope,
        rightsValidUntil: row.rightsValidUntil,
        modelVerified: row.modelVerified,
        confirmedModel: row.confirmedModel,
        originalSourceUrl: row.originalSourceUrl,
        copyrightHolder: row.copyrightHolder,
      })),
      aircraftId,
      model,
      category,
      territory,
    );

    res.setHeader('Cache-Control', 'no-store');
    res.json({ data: media, total: media.length });
  } catch (error) {
    console.error('GET /api/media/catalog/:aircraftId error:', error);
    res.status(500).json({ error: 'Failed to resolve approved media' });
  }
}

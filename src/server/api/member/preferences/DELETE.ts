import type { Request, Response } from 'express';
import { eq } from 'drizzle-orm';
import { db } from '../../../db/client.js';
import { memberConsentEvents, memberPreferences } from '../../../db/schema.js';
import { getAuthenticatedMemberId } from '../../../lib/member-session.js';

export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    const userId = await getAuthenticatedMemberId(req);
    if (!userId) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    await db.transaction(async (tx) => {
      await tx.delete(memberConsentEvents).where(eq(memberConsentEvents.userId, userId));
      await tx.delete(memberPreferences).where(eq(memberPreferences.userId, userId));
    });

    res.setHeader('Cache-Control', 'private, no-store');
    res.json({ ok: true });
  } catch {
    res.status(503).json({ error: 'Member preferences could not be deleted.' });
  }
}

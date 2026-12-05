import type { Request, Response } from 'express';
import { asc, eq } from 'drizzle-orm';
import { db } from '../../../db/client.js';
import { memberConsentEvents, memberPreferences } from '../../../db/schema.js';
import { DEFAULT_MEMBER_PREFERENCES } from '../../../lib/member-preferences.js';
import { getAuthenticatedMemberId } from '../../../lib/member-session.js';

export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    const userId = await getAuthenticatedMemberId(req);
    if (!userId) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const [preferences] = await db
      .select({
        homeAirportIata: memberPreferences.homeAirportIata,
        distanceUnits: memberPreferences.distanceUnits,
        serviceUpdatesEnabled: memberPreferences.serviceUpdatesEnabled,
        monthlyDigestEnabled: memberPreferences.monthlyDigestEnabled,
        lifecycleRemindersEnabled: memberPreferences.lifecycleRemindersEnabled,
      })
      .from(memberPreferences)
      .where(eq(memberPreferences.userId, userId))
      .limit(1);
    const consentHistory = await db
      .select({
        consentType: memberConsentEvents.consentType,
        enabled: memberConsentEvents.enabled,
        policyVersion: memberConsentEvents.policyVersion,
        source: memberConsentEvents.source,
        createdAt: memberConsentEvents.createdAt,
      })
      .from(memberConsentEvents)
      .where(eq(memberConsentEvents.userId, userId))
      .orderBy(asc(memberConsentEvents.createdAt));

    res.setHeader('Cache-Control', 'private, no-store');
    res.json({
      preferences: preferences ?? DEFAULT_MEMBER_PREFERENCES,
      consentHistory,
    });
  } catch {
    res.status(503).json({ error: 'Member preferences are temporarily unavailable.' });
  }
}

import type { Request, Response } from 'express';
import { eq } from 'drizzle-orm';
import { db } from '../../../db/client.js';
import { memberConsentEvents, memberPreferences } from '../../../db/schema.js';
import {
  changedConsentEvents,
  DEFAULT_MEMBER_PREFERENCES,
  validateMemberPreferencesPatch,
  type MemberPreferences,
} from '../../../lib/member-preferences.js';
import { getAuthenticatedMemberId } from '../../../lib/member-session.js';

const CONSENT_POLICY_VERSION = 'member-preferences-v1';

export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    const userId = await getAuthenticatedMemberId(req);
    if (!userId) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const validation = validateMemberPreferencesPatch(req.body);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const preferences = await db.transaction(async (tx) => {
      const [stored] = await tx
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

      const previous = stored ?? DEFAULT_MEMBER_PREFERENCES;
      const next = { ...previous, ...validation.patch };
      const consentEvents = changedConsentEvents(previous, next);

      await tx.insert(memberPreferences).values({ userId, ...next }).onDuplicateKeyUpdate({
        set: {
          ...next,
          updatedAt: new Date(),
        },
      });

      if (consentEvents.length > 0) {
        await tx.insert(memberConsentEvents).values(consentEvents.map((event) => ({
          userId,
          consentType: event.consentType,
          enabled: event.enabled,
          policyVersion: CONSENT_POLICY_VERSION,
          source: 'member-settings',
        })));
      }

      return { userId, ...next } satisfies MemberPreferences;
    });

    res.setHeader('Cache-Control', 'private, no-store');
    res.json({ preferences });
  } catch {
    res.status(503).json({ error: 'Member preferences could not be saved.' });
  }
}

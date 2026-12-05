export type MemberPreferences = {
  userId: string;
  homeAirportIata: string | null;
  distanceUnits: 'imperial' | 'metric';
  serviceUpdatesEnabled: boolean;
  monthlyDigestEnabled: boolean;
  lifecycleRemindersEnabled: boolean;
};

export type MemberPreferencesPatch = Partial<Omit<MemberPreferences, 'userId'>>;

export const DEFAULT_MEMBER_PREFERENCES: Omit<MemberPreferences, 'userId'> = {
  homeAirportIata: null,
  distanceUnits: 'imperial',
  serviceUpdatesEnabled: false,
  monthlyDigestEnabled: false,
  lifecycleRemindersEnabled: false,
};

const ALLOWED_KEYS = new Set([
  'homeAirportIata',
  'distanceUnits',
  'serviceUpdatesEnabled',
  'monthlyDigestEnabled',
  'lifecycleRemindersEnabled',
]);

export type PatchValidation =
  | { ok: true; patch: MemberPreferencesPatch }
  | { ok: false; error: string };

export function validateMemberPreferencesPatch(input: unknown): PatchValidation {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    return { ok: false, error: 'Request body must be an object.' };
  }

  const record = input as Record<string, unknown>;
  const keys = Object.keys(record);
  if (keys.length === 0) return { ok: false, error: 'At least one preference is required.' };
  if (keys.some((key) => !ALLOWED_KEYS.has(key))) {
    return { ok: false, error: 'Request contains an unsupported field.' };
  }

  const patch: MemberPreferencesPatch = {};
  for (const key of keys) {
    const value = record[key];
    switch (key) {
      case 'homeAirportIata':
        if (value === null) {
          patch.homeAirportIata = null;
        } else if (typeof value === 'string' && /^[A-Za-z]{3}$/.test(value.trim())) {
          patch.homeAirportIata = value.trim().toUpperCase();
        } else {
          return { ok: false, error: 'Home airport must be a three-letter IATA code or null.' };
        }
        break;
      case 'distanceUnits':
        if (value !== 'imperial' && value !== 'metric') {
          return { ok: false, error: 'Distance units must be imperial or metric.' };
        }
        patch.distanceUnits = value;
        break;
      case 'serviceUpdatesEnabled':
      case 'monthlyDigestEnabled':
      case 'lifecycleRemindersEnabled':
        if (typeof value !== 'boolean') {
          return { ok: false, error: `${key} must be a boolean.` };
        }
        patch[key] = value;
        break;
    }
  }

  return { ok: true, patch };
}

const CONSENT_FIELDS = [
  ['serviceUpdatesEnabled', 'service_updates'],
  ['monthlyDigestEnabled', 'monthly_digest'],
  ['lifecycleRemindersEnabled', 'lifecycle_reminders'],
] as const;

export function changedConsentEvents(
  previous: Omit<MemberPreferences, 'userId'>,
  next: Omit<MemberPreferences, 'userId'>,
): Array<{ consentType: typeof CONSENT_FIELDS[number][1]; enabled: boolean }> {
  return CONSENT_FIELDS.flatMap(([field, consentType]) =>
    previous[field] === next[field] ? [] : [{ consentType, enabled: next[field] }],
  );
}

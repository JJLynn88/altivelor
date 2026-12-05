import { describe, expect, it } from 'vitest';
import {
  changedConsentEvents,
  DEFAULT_MEMBER_PREFERENCES,
  validateMemberPreferencesPatch,
} from './member-preferences.js';

const defaults = DEFAULT_MEMBER_PREFERENCES;

describe('member preference validation and consent', () => {
  it('defaults all optional communications to off', () => {
    expect(defaults).toMatchObject({
      serviceUpdatesEnabled: false,
      monthlyDigestEnabled: false,
      lifecycleRemindersEnabled: false,
    });
  });

  it('normalizes an explicitly supplied home airport and accepts privacy settings', () => {
    expect(validateMemberPreferencesPatch({
      homeAirportIata: ' jfk ',
      distanceUnits: 'metric',
      monthlyDigestEnabled: true,
    })).toEqual({
      ok: true,
      patch: {
        homeAirportIata: 'JFK',
        distanceUnits: 'metric',
        monthlyDigestEnabled: true,
      },
    });
  });

  it.each([
    null,
    [],
    {},
    { homeAirportIata: 'JFKL' },
    { distanceUnits: 'nautical' },
    { monthlyDigestEnabled: 'yes' },
    { userId: 'another-account', monthlyDigestEnabled: true },
  ])('rejects invalid or non-allowlisted updates: %o', (input) => {
    expect(validateMemberPreferencesPatch(input).ok).toBe(false);
  });

  it('records only changed consent flags, including revocations', () => {
    expect(changedConsentEvents(defaults, {
      ...defaults,
      monthlyDigestEnabled: true,
      lifecycleRemindersEnabled: true,
    })).toEqual([
      { consentType: 'monthly_digest', enabled: true },
      { consentType: 'lifecycle_reminders', enabled: true },
    ]);
    expect(changedConsentEvents(
      { ...defaults, monthlyDigestEnabled: true },
      defaults,
    )).toEqual([{ consentType: 'monthly_digest', enabled: false }]);
  });
});

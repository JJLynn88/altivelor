import { describe, expect, it } from 'vitest';
import { resolveAircraftMediaUrl, resolveAircraftMediaZone, resolveFloorPlanUrl } from '../aircraft-media-resolver';
import { SHOWROOM_AIRCRAFT, type MediaZone } from '../showroom-data';

const kingAir = SHOWROOM_AIRCRAFT.find((aircraft) => aircraft.id === 'king-air-360')!;
const approved: MediaZone = {
  zone: 'Exterior',
  description: 'Test photograph',
  slot: 'test/king-air-360',
  available: true,
  sourceNote: 'Test data',
  photoClassification: {
    tier: 'verified',
    confirmedModel: kingAir.fullName,
    source: 'Test manufacturer',
    sourceUrl: 'https://example.com/test',
    copyrightHolder: 'Test manufacturer',
    usagePermission: 'confirmed',
    verificationNote: 'Fixture',
    verifiedAt: '2026-12-04',
  },
};

describe('public aircraft media', () => {
  it('serves approved media for the exact model and category', () => {
    const aircraft = { ...kingAir, mediaZones: [approved] };
    expect(resolveAircraftMediaUrl(aircraft, 'Exterior')).toBe('/airo-assets/images/test/king-air-360');
    expect(resolveAircraftMediaUrl(aircraft, 'Flight Deck')).toBeNull();
    expect(resolveAircraftMediaZone(kingAir, approved)).toBeNull();
  });

  it('skips an unusable asset and finds a later approved slot in the same category', () => {
    const aircraft = { ...kingAir, mediaZones: [{ ...approved, available: false }, approved] };
    expect(resolveAircraftMediaUrl(aircraft, 'Exterior')).toBe('/airo-assets/images/test/king-air-360');
  });

  it.each([
    { tier: 'generic' },
    { confirmedModel: 'Beechcraft King Air 360ER' },
    { usagePermission: 'pending' },
    { sourceUrl: null },
  ] as const)('rejects invalid approval metadata %o', (changes) => {
    const zone = { ...approved, photoClassification: { ...approved.photoClassification!, ...changes } };
    expect(resolveAircraftMediaUrl({ ...kingAir, mediaZones: [zone] }, 'Exterior')).toBeNull();
  });

  it('rejects legacy hero slots and floor plans pending rights', () => {
    expect(resolveAircraftMediaUrl(kingAir, 'Hero')).toBeNull();
    for (const config of kingAir.floorPlanConfigs) {
      expect(resolveFloorPlanUrl(kingAir, config)).toBeNull();
    }
  });
});

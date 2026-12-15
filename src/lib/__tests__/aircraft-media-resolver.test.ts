import { describe, expect, it, vi } from 'vitest';
import { resolveAircraftMediaUrl, resolveAircraftMediaZone, resolveFloorPlanUrl, resolveIllustrativeCabinMedia } from '../aircraft-media-resolver';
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
    // An unapproved zone must never surface; only the labelled original rendering may resolve.
    expect(resolveAircraftMediaUrl({ ...kingAir, mediaZones: [zone] }, 'Exterior')).toBe('/media/renders/king-air-360.jpg');
  });

  it('rejects legacy hero slots and floor plans pending rights', () => {
    expect(resolveAircraftMediaUrl(kingAir, 'Hero')).toBe('/media/renders/king-air-360.jpg');
    for (const config of kingAir.floorPlanConfigs) {
      expect(resolveFloorPlanUrl(kingAir, config)).toBeNull();
    }
  });

  it('resolves exact-model local cabin illustrations for all 26 showroom records', () => {
    expect(SHOWROOM_AIRCRAFT).toHaveLength(26);
    for (const aircraft of SHOWROOM_AIRCRAFT) {
      const illustration = resolveIllustrativeCabinMedia(aircraft);
      expect(illustration?.url).toMatch(/^\/(airo-assets\/uploads|media\/cabins)\//);
      expect(illustration?.label).toBe('ai-generated');
      expect(illustration?.provenanceNote).toContain('not verified aircraft photography');
    }
  });

  it('provides exact priority turboprop cabin slots beginning with the six launch models', () => {
    const priorityIds = [
      'king-air-260',
      'king-air-360',
      'king-air-360er',
      'pc-12-ngx',
      'tbm-960',
      'piper-m600',
    ];

    for (const id of priorityIds) {
      const aircraft = SHOWROOM_AIRCRAFT.find((entry) => entry.id === id);
      expect(aircraft, `missing priority catalog record ${id}`).toBeDefined();
      expect(resolveIllustrativeCabinMedia(aircraft!), `missing exact cabin illustration for ${id}`).not.toBeNull();
    }
  });

  it('uses the PC-12 NGX tour club image and applies publication approval', () => {
    const aircraft = SHOWROOM_AIRCRAFT.find(entry => entry.id === 'pc-12-ngx')!;
    expect(resolveIllustrativeCabinMedia(aircraft)?.url).toBe('/media/cabins/pc-12-ngx/club.jpg');
    vi.stubEnv('VITE_REQUIRE_PUBLICATION_APPROVAL', 'true');
    try {
      expect(resolveIllustrativeCabinMedia(aircraft)).toBeNull();
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('hides every generated cabin source under strict publication policy', () => {
    expect(SHOWROOM_AIRCRAFT.some(aircraft =>
      resolveIllustrativeCabinMedia(aircraft)?.url.startsWith('/airo-assets/uploads/'),
    )).toBe(true);
    vi.stubEnv('VITE_REQUIRE_PUBLICATION_APPROVAL', 'true');
    try {
      for (const aircraft of SHOWROOM_AIRCRAFT) {
        expect(resolveIllustrativeCabinMedia(aircraft), aircraft.id).toBeNull();
      }
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('rejects a cabin slot mapped to a different aircraft', () => {
    expect(resolveIllustrativeCabinMedia({
      ...kingAir,
      cabinEnvSlot: 'showroom/g700-cabin-env',
    })).toBeNull();
  });
});

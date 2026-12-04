import { describe, expect, it } from 'vitest';
import { resolveDatabaseMedia, type MediaCandidate } from './media-rights-resolver';

const approved: MediaCandidate = {
  aircraftId: 'king-air-360',
  aircraftModel: 'King Air 360',
  zone: 'Exterior',
  mediaCategory: 'exterior',
  approvedPath: '/shared-storage/public/assets/media-approved/king-air-360/exterior.webp',
  approvalStatus: 'approved',
  publicationRightsStatus: 'approved',
  publicationScope: 'showroom,global',
  rightsValidUntil: '2099-01-01T00:00:00Z',
  modelVerified: true,
  confirmedModel: 'Beechcraft King Air 360',
  originalSourceUrl: 'https://example.com/manufacturer',
  copyrightHolder: 'Textron Aviation',
};

const now = new Date('2026-12-04T00:00:00Z');

describe('database media rights resolver', () => {
  it('returns only exact-model, approved, attributed showroom media', () => {
    expect(resolveDatabaseMedia(
      [approved], 'king-air-360', 'Beechcraft King Air 360', 'exterior', 'global', now,
    )).toEqual([{
      url: '/assets/media-approved/king-air-360/exterior.webp',
      category: 'exterior',
      zone: 'Exterior',
      sourceUrl: 'https://example.com/manufacturer',
      copyrightHolder: 'Textron Aviation',
    }]);
  });

  it.each([
    ['wrong model', { confirmedModel: 'Beechcraft King Air 360ER' }],
    ['model unverified', { modelVerified: false }],
    ['approval pending', { approvalStatus: 'pending-review' }],
    ['rights restricted', { publicationRightsStatus: 'restricted' }],
    ['rights expired', { rightsValidUntil: '2026-12-03T00:00:00Z' }],
    ['wrong publication scope', { publicationScope: 'private-office' }],
    ['wrong territory', { publicationScope: 'showroom,us' }],
    ['missing source', { originalSourceUrl: null }],
  ] as const)('rejects %s', (_label, changes) => {
    expect(resolveDatabaseMedia(
      [{ ...approved, ...changes }], 'king-air-360', 'Beechcraft King Air 360', 'exterior', 'global', now,
    ).length).toBe(0);
  });

  it('does not substitute a different aircraft or category', () => {
    expect(resolveDatabaseMedia(
      [{ ...approved, aircraftId: 'citation-latitude' }],
      'king-air-360', 'Beechcraft King Air 360', 'exterior', 'global', now,
    ).length).toBe(0);
    expect(resolveDatabaseMedia(
      [{ ...approved, mediaCategory: 'cabin' }],
      'king-air-360', 'Beechcraft King Air 360', 'exterior', 'global', now,
    ).length).toBe(0);
  });
});

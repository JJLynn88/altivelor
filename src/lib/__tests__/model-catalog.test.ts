import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CONCEPT_RENDER_IDS } from '../aircraft-media-resolver';
import { CATALOG, catalogImageUrl, libraryProgress, REVIEW_DATE } from '../model-catalog';
import { SHOWROOM_AIRCRAFT } from '../showroom-data';

const publicPath = (url: string) => resolve(__dirname, '../../../public', url.slice(1));
const MAX_BYTES = 900 * 1024;

describe('model catalog regression gates', () => {
  it('has unique ids, none colliding with showroom models, and shipped optimised images', () => {
    const ids = CATALOG.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      expect(SHOWROOM_AIRCRAFT.some((a) => a.id === id), `${id} duplicates a showroom model`).toBe(false);
      const file = publicPath(catalogImageUrl(id));
      expect(existsSync(file), `${id} image missing`).toBe(true);
      expect(statSync(file).size, `${id} exceeds size budget`).toBeLessThan(MAX_BYTES);
    }
  });

  it('records review metadata, distinguishing features and disclosed deviations', () => {
    for (const c of CATALOG) {
      expect(c.keyFeatures.length, c.id).toBeGreaterThan(0);
      expect(c.review.status).toBe('approved');
      expect(c.review.reviewedOn).toBe(REVIEW_DATE);
    }
  });

  it('keeps catalog entries out of sale inventory and showroom specifications', () => {
    for (const c of CATALOG) {
      expect(c).not.toHaveProperty('price');
      expect(c).not.toHaveProperty('registration');
      expect(c).not.toHaveProperty('maxRangeNm');
    }
  });

  it('reports honest progress against the 25/50/100/150 batches', () => {
    const progress = libraryProgress(CONCEPT_RENDER_IDS);
    expect(progress.approved).toBe(CONCEPT_RENDER_IDS.length + CATALOG.length);
    expect(progress.nextTarget).toBe(50);
    expect(progress.remainingToNext).toBe(50 - progress.approved);
  });
});

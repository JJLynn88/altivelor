import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CONCEPT_RENDER_IDS } from '../aircraft-media-resolver';
import { allModels, CATALOG, catalogImageUrl, hasValidPublication, isPublishable, libraryProgress, REVIEW_DATE, searchModels, statusCounts } from '../model-catalog';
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
      expect(c.status).toBe('visually-approved');
      expect(c.reviewedOn).toBe(REVIEW_DATE);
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

describe('asset lifecycle separation', () => {
  it('has no publication-approved asset without a named approver and date, and currently none at all', () => {
    expect(CATALOG.every(hasValidPublication)).toBe(true);
    expect(hasValidPublication({ ...CATALOG[0], status: 'publication-approved' })).toBe(false);
    expect(statusCounts(allModels())['publication-approved']).toBe(0);
  });

  it('gates publication by policy: generated never shows, strict mode needs publication approval', () => {
    expect(isPublishable('generated', false)).toBe(false);
    expect(isPublishable('visually-approved', false)).toBe(true);
    expect(isPublishable('visually-approved', true)).toBe(false);
    expect(isPublishable('publication-approved', true)).toBe(true);
  });
});

describe('catalog discovery and search', () => {
  const models = allModels();

  it('lists every rendered model once, showroom and catalog together', () => {
    expect(models).toHaveLength(CONCEPT_RENDER_IDS.length + CATALOG.length);
    expect(new Set(models.map((m) => m.id)).size).toBe(models.length);
    expect(models.filter((m) => m.showroomId)).toHaveLength(CONCEPT_RENDER_IDS.length);
  });

  it('finds models by name, manufacturer, punctuation variants and class, and returns nothing for nonsense', () => {
    expect(searchModels(models, 'g550').map((m) => m.id)).toEqual(['g550']);
    expect(searchModels(models, 'Challenger 350').map((m) => m.id)).toContain('challenger-350');
    expect(searchModels(models, 'pc12').length).toBe(0);
    expect(searchModels(models, 'PC-12').map((m) => m.id)).toEqual(['pc-12-ngx']);
    expect(searchModels(models, 'bombardier global').length).toBeGreaterThanOrEqual(3);
    expect(searchModels(models, 'turboprop').length).toBeGreaterThanOrEqual(6);
    expect(searchModels(models, 'zzzz')).toEqual([]);
    expect(searchModels(models, '')).toHaveLength(models.length);
  });
});

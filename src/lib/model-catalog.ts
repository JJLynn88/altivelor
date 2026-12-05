/**
 * Model catalog: original concept renderings for aircraft models and variants (Directive 050 / #28).
 *
 * This is a visual reference catalog only. It is deliberately separate from the showroom dataset (which carries
 * audited specifications) and from sale inventory: an entry here is NOT a listing, NOT a verified specification
 * record and NOT evidence that an aircraft is for sale. Specifications for a model must be sourced and reviewed
 * before it is promoted into the showroom. Renderings are AI-generated originals and must always be labelled.
 */

export interface CatalogEntry {
  id: string;
  manufacturer: string;
  model: string;
  variant?: string;
  family: string;
  cabinClass: 'Light' | 'Midsize' | 'Super Midsize' | 'Large Cabin' | 'Ultra Long Range' | 'Turboprop' | 'Airliner VIP';
  /** Distinguishing features the rendering prompt required; reviewers check these against the image. */
  keyFeatures: string[];
  review: {
    status: 'approved';
    reviewedOn: string;
    /** Known visual deviations from the real aircraft, disclosed rather than hidden. */
    knownDeviations: string[];
  };
}

export const LIBRARY_DIR = '/media/library';
export const TARGET_BATCHES = [25, 50, 100, 150] as const;
export const REVIEW_DATE = '2026-12-05';
export const RENDER_LABEL = 'Altivelor concept rendering · not photography';

const entry = (e: Omit<CatalogEntry, 'review'> & { deviations?: string[] }): CatalogEntry => {
  const { deviations, ...rest } = e;
  return { ...rest, review: { status: 'approved', reviewedOn: REVIEW_DATE, knownDeviations: deviations ?? [] } };
};

export const CATALOG: CatalogEntry[] = [
  entry({ id: 'g450', manufacturer: 'Gulfstream', model: 'G450', family: 'Gulfstream large cabin', cabinClass: 'Large Cabin', keyFeatures: ['T-tail', 'rear engines', 'oval windows', 'winglets'], deviations: ['Window count approximate'] }),
  entry({ id: 'g550', manufacturer: 'Gulfstream', model: 'G550', family: 'Gulfstream large cabin', cabinClass: 'Ultra Long Range', keyFeatures: ['T-tail', 'rear engines', 'oval windows', 'winglets'], deviations: ['Shows about 20 cabin windows; the real aircraft has about 14'] }),
  entry({ id: 'challenger-650', manufacturer: 'Bombardier', model: 'Challenger 650', family: 'Bombardier Challenger', cabinClass: 'Large Cabin', keyFeatures: ['wide body', 'T-tail', 'rear engines', 'winglets'], deviations: ['Window count approximate'] }),
  entry({ id: 'challenger-350', manufacturer: 'Bombardier', model: 'Challenger 350', family: 'Bombardier Challenger', cabinClass: 'Super Midsize', keyFeatures: ['wide body', 'T-tail', 'rear engines', 'winglets'], deviations: ['Shows about 12 windows; the real aircraft has fewer'] }),
  entry({ id: 'global-6500', manufacturer: 'Bombardier', model: 'Global 6500', family: 'Bombardier Global', cabinClass: 'Ultra Long Range', keyFeatures: ['long fuselage', 'T-tail', 'two rear engines', 'winglets'] }),
];

export const catalogImageUrl = (id: string) => `${LIBRARY_DIR}/${id}.jpg`;

/** Count of distinct approved models and variants, including the showroom's own renderings. */
export function libraryProgress(showroomRenderIds: readonly string[]) {
  const ids = new Set([...showroomRenderIds, ...CATALOG.map((c) => c.id)]);
  const total = ids.size;
  const nextTarget = TARGET_BATCHES.find((target) => total < target) ?? null;
  return { approved: total, nextTarget, remainingToNext: nextTarget === null ? 0 : nextTarget - total, goal: 150 };
}

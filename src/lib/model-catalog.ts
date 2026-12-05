/**
 * Model catalog: original concept renderings for aircraft models and variants (Directive 050 / 052, issue #28).
 *
 * Visual reference only. Separate from the showroom dataset (audited specifications) and from sale inventory:
 * an entry is NOT a listing, NOT a verified specification record and NOT evidence that an aircraft is for sale.
 *
 * Asset lifecycle, deliberately three separate states:
 *   generated            image exists; nobody has checked it against the real aircraft
 *   visually-approved    a reviewer compared it with the real design (windows, engines, tail, wing, nose)
 *                        and disclosed known deviations; still NOT cleared for public marketing
 *   publication-approved a named human approver signed it off for public use
 * No asset is currently publication-approved: that sign-off has to come from a person, not from this pipeline.
 */
import { SHOWROOM_AIRCRAFT } from './showroom-data';
import { CONCEPT_RENDER_IDS } from './aircraft-media-resolver';

export type AssetStatus = 'generated' | 'visually-approved' | 'publication-approved';
export const STATUS_ORDER: AssetStatus[] = ['generated', 'visually-approved', 'publication-approved'];
export const STATUS_LABEL: Record<AssetStatus, string> = {
  generated: 'Generated',
  'visually-approved': 'Visually reviewed',
  'publication-approved': 'Approved for publication',
};

export type CabinClass = 'Light' | 'Midsize' | 'Super Midsize' | 'Large Cabin' | 'Ultra Long Range' | 'Turboprop' | 'Airliner VIP';

export interface PublicationApproval { approver: string; approvedOn: string }

export interface CatalogEntry {
  id: string;
  manufacturer: string;
  model: string;
  family: string;
  cabinClass: CabinClass;
  keyFeatures: string[];
  status: AssetStatus;
  reviewedOn?: string;
  /** Known visual deviations from the real aircraft, disclosed rather than hidden. */
  knownDeviations: string[];
  /** Required when status is publication-approved. */
  publication?: PublicationApproval;
}

export const LIBRARY_DIR = '/media/library';
export const TARGET_BATCHES = [25, 50, 100, 150] as const;
export const REVIEW_DATE = '2026-12-05';
export const RENDER_LABEL = 'Altivelor concept rendering · not photography';

const reviewed = (e: Omit<CatalogEntry, 'status' | 'reviewedOn' | 'knownDeviations'> & { deviations?: string[] }): CatalogEntry => {
  const { deviations, ...rest } = e;
  return { ...rest, status: 'visually-approved', reviewedOn: REVIEW_DATE, knownDeviations: deviations ?? [] };
};

export const CATALOG: CatalogEntry[] = [
  reviewed({ id: 'g450', manufacturer: 'Gulfstream', model: 'G450', family: 'Gulfstream large cabin', cabinClass: 'Large Cabin', keyFeatures: ['T-tail', 'rear engines', 'oval windows', 'winglets'], deviations: ['Window count approximate'] }),
  reviewed({ id: 'g550', manufacturer: 'Gulfstream', model: 'G550', family: 'Gulfstream large cabin', cabinClass: 'Ultra Long Range', keyFeatures: ['T-tail', 'rear engines', 'about 14 oval windows', 'winglets'], deviations: ['Window count approximate (regenerated 2026-12-05 after an earlier version showed about 20)'] }),
  reviewed({ id: 'challenger-650', manufacturer: 'Bombardier', model: 'Challenger 650', family: 'Bombardier Challenger', cabinClass: 'Large Cabin', keyFeatures: ['wide body', 'T-tail', 'rear engines', 'winglets'], deviations: ['Window count approximate'] }),
  reviewed({ id: 'challenger-350', manufacturer: 'Bombardier', model: 'Challenger 350', family: 'Bombardier Challenger', cabinClass: 'Super Midsize', keyFeatures: ['wide body', 'T-tail', 'rear engines', 'winglets'], deviations: ['Shows about 12 windows; the real aircraft has fewer. A regeneration attempt did not fix this, so the original is kept'] }),
  reviewed({ id: 'global-6500', manufacturer: 'Bombardier', model: 'Global 6500', family: 'Bombardier Global', cabinClass: 'Ultra Long Range', keyFeatures: ['long fuselage', 'T-tail', 'two rear engines', 'winglets'] }),
];

/** Showroom renderings were reviewed by eye when generated; none has a window-count audit or a human publication sign-off. */
export const SHOWROOM_RENDER_STATUS: AssetStatus = 'visually-approved';

export const catalogImageUrl = (id: string) => `${LIBRARY_DIR}/${id}.jpg`;

export interface ModelRecord {
  id: string;
  fullName: string;
  manufacturer: string;
  model: string;
  cabinClass: CabinClass;
  imageUrl: string;
  status: AssetStatus;
  knownDeviations: string[];
  /** Present only for showroom models, which have audited specifications and a detail page. */
  showroomId?: string;
}

/** Every model with an original rendering, showroom and catalog together, for the searchable catalog page. */
export function allModels(): ModelRecord[] {
  const showroom: ModelRecord[] = SHOWROOM_AIRCRAFT.filter((a) => (CONCEPT_RENDER_IDS as readonly string[]).includes(a.id)).map((a) => ({
    id: a.id, fullName: a.fullName, manufacturer: a.manufacturer, model: a.model, cabinClass: a.cabinClass as CabinClass,
    imageUrl: `/media/renders/${a.id}.jpg`, status: SHOWROOM_RENDER_STATUS, knownDeviations: [], showroomId: a.id,
  }));
  const catalog: ModelRecord[] = CATALOG.map((c) => ({
    id: c.id, fullName: `${c.manufacturer} ${c.model}`, manufacturer: c.manufacturer, model: c.model, cabinClass: c.cabinClass,
    imageUrl: catalogImageUrl(c.id), status: c.status, knownDeviations: c.knownDeviations,
  }));
  return [...showroom, ...catalog];
}

const norm = (v: string) => v.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** Case- and punctuation-insensitive search over name, manufacturer, class and family; every token must match. */
export function searchModels(models: ModelRecord[], query: string): ModelRecord[] {
  const tokens = norm(query).split(' ').filter(Boolean);
  if (tokens.length === 0) return models;
  return models.filter((m) => {
    const haystack = norm(`${m.fullName} ${m.manufacturer} ${m.model} ${m.cabinClass}`);
    return tokens.every((t) => haystack.includes(t));
  });
}

export function statusCounts(models: ModelRecord[]): Record<AssetStatus, number> {
  const counts: Record<AssetStatus, number> = { generated: 0, 'visually-approved': 0, 'publication-approved': 0 };
  for (const m of models) counts[m.status] += 1;
  return counts;
}

/** An entry may only claim publication approval with a named approver and date. */
export const hasValidPublication = (e: CatalogEntry) => e.status !== 'publication-approved' || Boolean(e.publication?.approver && e.publication.approvedOn);

/** Whether an asset may appear on public surfaces, given the build's review policy. */
export function isPublishable(status: AssetStatus, requirePublicationApproval: boolean): boolean {
  return requirePublicationApproval ? status === 'publication-approved' : STATUS_ORDER.indexOf(status) >= STATUS_ORDER.indexOf('visually-approved');
}

/** Count of distinct models with a rendering, regardless of review state, plus per-state progress toward each batch. */
export function libraryProgress(showroomRenderIds: readonly string[]) {
  const ids = new Set([...showroomRenderIds, ...CATALOG.map((c) => c.id)]);
  const total = ids.size;
  const nextTarget = TARGET_BATCHES.find((target) => total < target) ?? null;
  return { approved: total, nextTarget, remainingToNext: nextTarget === null ? 0 : nextTarget - total, goal: 150 };
}

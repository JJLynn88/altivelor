/**
 * Single source of truth for aircraft imagery, classification and cross-page links (Directive 054).
 *
 * Every customer-facing page and component gets aircraft visuals and aircraft URLs from here, and aircraft facts
 * (specifications, cabin configurations, passenger counts, comparison data) from SHOWROOM_AIRCRAFT. Nothing else
 * may keep a private copy; src/lib/__tests__/asset-consistency.test.ts enforces this.
 *
 * Asset classification:
 *   legacy        schematic or cartoon-style drawings. Technical contexts only, never marketing surfaces.
 *   in-review     exists but is not cleared for customer-facing use
 *   approved      reviewed against the real design, labelled, allowed on customer-facing surfaces
 *   publish-ready approved AND signed off by a named human (or manufacturer-verified); the only class shown when
 *                 VITE_REQUIRE_PUBLICATION_APPROVAL=true
 */
import { requirePublicationApproval } from './demo-mode';
import {
  resolveAircraftMedia,
  resolveConceptRender,
  resolveIllustrativeCabinMedia,
  type MediaAssetLabel,
  type ResolvedMedia,
} from './aircraft-media-resolver';
import type { ShowroomAircraft } from './showroom-data';

export type AssetClass = 'legacy' | 'in-review' | 'approved' | 'publish-ready';

export const ASSET_CLASS_LABEL: Record<AssetClass, string> = {
  legacy: 'Legacy (technical use only)',
  'in-review': 'In review',
  approved: 'Approved',
  'publish-ready': 'Publish-ready',
};

export interface ClassifiedAsset extends ResolvedMedia {
  assetClass: AssetClass;
}

const CLASS_BY_LABEL: Record<MediaAssetLabel, AssetClass> = {
  'manufacturer-verified': 'publish-ready',
  'ai-generated': 'approved',
  'demo-licensed': 'approved',
  'manufacturer-reference': 'in-review',
  'generic-stock': 'legacy',
  unclassified: 'in-review',
};

export const classifyMedia = (media: ResolvedMedia): AssetClass => CLASS_BY_LABEL[media.label];

/** Customer-facing surfaces may only show approved or publish-ready assets (publish-ready only in strict mode). */
export function isCustomerFacing(assetClass: AssetClass, strict = requirePublicationApproval()): boolean {
  return strict ? assetClass === 'publish-ready' : assetClass === 'approved' || assetClass === 'publish-ready';
}

const gate = (media: ResolvedMedia | null): ClassifiedAsset | null => {
  if (!media) return null;
  const assetClass = classifyMedia(media);
  return isCustomerFacing(assetClass) ? { ...media, assetClass } : null;
};

/** Hero/exterior image: manufacturer-verified photo, then Altivelor concept rendering, then licensed demo photo. */
export const exteriorAsset = (aircraft: ShowroomAircraft): ClassifiedAsset | null => gate(resolveAircraftMedia(aircraft, 'Exterior'));

/** Cabin image: verified cabin photo, otherwise the exact-model original cabin illustration. */
export const cabinAsset = (aircraft: ShowroomAircraft): ClassifiedAsset | null =>
  gate(resolveAircraftMedia(aircraft, 'Cabin') ?? resolveIllustrativeCabinMedia(aircraft));

export const conceptRenderAsset = (aircraft: Pick<ShowroomAircraft, 'id'>): ClassifiedAsset | null => gate(resolveConceptRender(aircraft));

/** Technical drawings are legacy-class by definition; they may only appear inside a [data-technical-context] wrapper. */
export const LEGACY_TECHNICAL_VISUALS = ['AircraftExteriorIllustration', 'CabinLayoutSchematic'] as const;

export interface AssetReportRow {
  id: string;
  exterior: AssetClass | 'missing';
  cabin: AssetClass | 'missing';
}

/** Per-aircraft classification summary used by tests and the progress report. */
export function assetReport(fleet: readonly ShowroomAircraft[]): AssetReportRow[] {
  const cls = (media: ResolvedMedia | null): AssetClass | 'missing' => (media ? classifyMedia(media) : 'missing');
  return fleet.map((aircraft) => ({
    id: aircraft.id,
    exterior: cls(resolveAircraftMedia(aircraft, 'Exterior')),
    cabin: cls(resolveAircraftMedia(aircraft, 'Cabin') ?? resolveIllustrativeCabinMedia(aircraft)),
  }));
}

// ─── Links: one definition of every aircraft-specific URL ────────────────────

export const aircraftPath = (id: string) => `/virtual-showroom/${encodeURIComponent(id)}`;
export const comparePath = (ids: readonly string[]) => `/virtual-showroom/compare?ids=${ids.map(encodeURIComponent).join(',')}`;
export const ownershipPath = (id: string) => `/ownership-intelligence?aircraft=${encodeURIComponent(id)}`;
export const charterPath = (id: string) => `/charter-network?aircraft=${encodeURIComponent(id)}`;

// Re-exported so pages and components import every visual from this one module.
export {
  CONCEPT_RENDER_IDS,
  isConceptRenderUrl,
  resolveAircraftMedia,
  resolveAircraftMediaUrl,
  resolveAircraftMediaZone,
  resolveConceptRender,
  resolveFloorPlanUrl,
  resolveIllustrativeCabinMedia,
  resolveLicensedPhoto,
} from './aircraft-media-resolver';
export type { MediaAssetLabel, MediaCategory, ResolvedMedia } from './aircraft-media-resolver';

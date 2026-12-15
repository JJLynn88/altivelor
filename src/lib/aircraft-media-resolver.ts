import type { ShowroomAircraft, MediaZone, FloorPlanConfig } from './showroom-data';
import mediaManifest from 'virtual:aircraft-media';
import { formatDemoCredit, resolveDemoExterior } from './demo-media';
import { requirePublicationApproval } from './demo-mode';

// ─── Public types ─────────────────────────────────────────────────────────────

export type MediaCategory =
  | 'Exterior'
  | 'Cabin'
  | 'Flight Deck'
  | 'Cargo Door'
  | 'Galley'
  | 'Lavatory'
  | 'Seating'
  | 'Baggage'
  | 'Forward Cabin'
  | 'Aft Cabin'
  | 'Main Cabin'
  | 'Private Suite'
  | 'Dining'
  | 'Hero'
  | 'Interior';

/**
 * How the asset was produced and what rights have been confirmed.
 * Used by components to render the correct provenance badge.
 */
export type MediaAssetLabel =
  | 'manufacturer-verified'   // Tier 1: manufacturer-authorized, usage confirmed
  | 'manufacturer-reference'  // Tier 2: model-specific, usage pending
  | 'ai-generated'            // AI-generated illustration — must be labeled
  | 'demo-licensed'           // Openly licensed photo, academic demonstration mode only
  | 'generic-stock'           // Tier 3: not model-specific
  | 'unclassified';           // No photoClassification present

export interface ResolvedMedia {
  url: string;
  label: MediaAssetLabel;
  /** Human-readable provenance note for display in UI */
  provenanceNote: string;
}

// ─── Category → zone name mapping ────────────────────────────────────────────

/** Zone names that satisfy a given category request (ordered by preference). */
const CATEGORY_ZONE_NAMES: Record<MediaCategory, string[]> = {
  Exterior:        ['Exterior'],
  Cabin:           ['Cabin', 'Main Cabin', 'Forward Cabin', 'Aft Cabin'],
  'Flight Deck':   ['Flight Deck', 'Cockpit'],
  'Cargo Door':    ['Cargo Door'],
  Galley:          ['Galley'],
  Lavatory:        ['Lavatory'],
  Seating:         ['Seating'],
  Baggage:         ['Baggage'],
  'Forward Cabin': ['Forward Cabin'],
  'Aft Cabin':     ['Aft Cabin'],
  'Main Cabin':    ['Main Cabin'],
  'Private Suite': ['Private Suite'],
  Dining:          ['Dining'],
  Hero:            ['Exterior'],
  Interior:        ['Cabin', 'Main Cabin', 'Forward Cabin'],
};

/** Public aircraft media requires exact identity, provenance and confirmed rights. */
export function resolveAircraftMediaZone(aircraft: ShowroomAircraft, zone: MediaZone): ResolvedMedia | null {
  const classification = zone.photoClassification;
  if (
    !aircraft.mediaZones.includes(zone) || !zone.available || !zone.slot ||
    classification?.tier !== 'verified' || classification.usagePermission !== 'confirmed' ||
    classification.confirmedModel !== aircraft.fullName || !classification.sourceUrl ||
    !classification.copyrightHolder || !classification.verifiedAt
  ) return null;

  return {
    url: `/airo-assets/images/${zone.slot}`,
    label: 'manufacturer-verified',
    provenanceNote: classification.source,
  };
}

export function resolveFloorPlanUrl(aircraft: ShowroomAircraft, config: FloorPlanConfig): string | null {
  if (!config.available || !aircraft.floorPlanConfigs.includes(config)) return null;
  const zone = aircraft.mediaZones.find((item) => item.zone === 'Floor Plan' && item.slot === config.slot);
  return zone ? resolveAircraftMediaZone(aircraft, zone)?.url ?? null : null;
}

/** Resolve only the aircraft's own local generated cabin illustration. */
export function resolveIllustrativeCabinMedia(
  aircraft: Pick<ShowroomAircraft, 'id' | 'cabinEnvSlot'>,
): ResolvedMedia | null {
  const expectedSlot = aircraft.id === 'king-air-360'
    ? 'showroom/king-air-360-interior'
    : `showroom/${aircraft.id}-cabin-env`;
  const slot = aircraft.cabinEnvSlot;
  if (!slot || slot !== expectedSlot) return null;

  const media = (mediaManifest as Record<string, { mediaType?: string; currentUrl?: string; showroomUrl?: string }>)[slot];
  const cabinDirectory = `/media/cabins/${aircraft.id}`;
  const showroomUrl = media?.showroomUrl;
  const isOwnClub = showroomUrl === `${cabinDirectory}/club.jpg` ||
    showroomUrl === `${cabinDirectory}/club-lounge.jpg`;
  if (requirePublicationApproval()) return null;
  const url = isOwnClub
    ? showroomUrl
    : media?.currentUrl?.startsWith('/airo-assets/uploads/') ? media.currentUrl : null;
  if (media?.mediaType !== 'generated' || !url) {
    return null;
  }

  return {
    url,
    label: 'ai-generated',
    provenanceNote: 'Original generated cabin illustration; not verified aircraft photography or listing imagery.',
  };
}

/** Every catalog aircraft has an original Altivelor concept rendering in public/media/renders/<id>.jpg. */
export const CONCEPT_RENDER_IDS = [
  'pc-12-ngx', 'phenom-300e', 'citation-latitude', 'challenger-3500', 'g280', 'g500', 'g600', 'g650er', 'g700', 'g800',
  'global-7500', 'global-8000', 'falcon-8x', 'falcon-10x', 'king-air-360', 'king-air-260', 'king-air-360er', 'tbm-960', 'tbm-980',
  'vision-jet-sf50', 'piper-m600', 'hondajet-elite-ii', 'citation-cj4-gen2', 'citation-xls-gen2', 'learjet-75-liberty', 'hawker-900xp',
] as const;

const CONCEPT_RENDER_NOTE = 'Original Altivelor concept rendering; not photography of a specific aircraft.';

export const isConceptRenderUrl = (url: string | null | undefined): boolean => Boolean(url?.startsWith('/media/renders/'));

/** Original concept rendering for marketing surfaces, when one exists for the model. */
export function resolveConceptRender(aircraft: Pick<ShowroomAircraft, 'id'>): ResolvedMedia | null {
  // No showroom rendering has a human publication sign-off yet, so the strict policy hides them all.
  if (requirePublicationApproval()) return null;
  return (CONCEPT_RENDER_IDS as readonly string[]).includes(aircraft.id)
    ? { url: `/media/renders/${aircraft.id}.jpg`, label: 'ai-generated', provenanceNote: CONCEPT_RENDER_NOTE }
    : null;
}

/** Openly licensed reference photograph (academic demonstration mode only). */
export function resolveLicensedPhoto(aircraft: Pick<ShowroomAircraft, 'id'>): ResolvedMedia | null {
  const demo = resolveDemoExterior(aircraft.id);
  return demo ? { url: demo.file, label: 'demo-licensed', provenanceNote: formatDemoCredit(demo) } : null;
}

/**
 * Resolve a verified, available media slot URL for the given aircraft and
 * category. Returns null when no verified image is available — callers MUST
 * render a placeholder, never substitute a generic image.
 *
 * @param aircraft  The aircraft record from showroom-data.
 * @param category  The media category requested.
 * @returns         ResolvedMedia (url + label + provenanceNote), or null.
 */
export function resolveAircraftMedia(
  aircraft: ShowroomAircraft,
  category: MediaCategory,
): ResolvedMedia | null {
  const zoneNames = CATEGORY_ZONE_NAMES[category] ?? [category];

  for (const name of zoneNames) {
    for (const zone of aircraft.mediaZones) {
      if (zone.zone !== name) continue;
      const resolved = resolveAircraftMediaZone(aircraft, zone);
      if (resolved) return resolved;
    }
  }

  // Original renderings keep the catalog visually consistent; licensed photographs are shown alongside them.
  if (category === 'Exterior' || category === 'Hero') {
    return resolveConceptRender(aircraft) ?? resolveLicensedPhoto(aircraft);
  }

  return null;
}

/**
 * Convenience wrapper — returns just the URL string for components that do not
 * need the label. Returns null when no verified image is available.
 */
export function resolveAircraftMediaUrl(
  aircraft: ShowroomAircraft,
  category: MediaCategory,
): string | null {
  return resolveAircraftMedia(aircraft, category)?.url ?? null;
}

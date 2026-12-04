import type { ShowroomAircraft, MediaZone, FloorPlanConfig } from './showroom-data';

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

/**
 * Universal Aircraft Media Resolver — Directive 019 / D022 P1
 *
 * Single source of truth for every aircraft image URL on the platform.
 *
 * Enforcement rules (D022 P1):
 * 1. Exact aircraft identity — zone must belong to the aircraft being resolved.
 * 2. Correct media category — zone name must match the requested category.
 * 3. Authentic source documentation — photoClassification must be present.
 * 4. Appropriate usage rights — usagePermission must be 'confirmed'.
 * 5. Availability flag — zone.available must be true.
 * 6. Explicit media type label — resolver returns the asset label alongside the URL
 *    so components can display the correct provenance badge.
 *
 * Legacy slot fallbacks (heroSlot / interiorSlot) are retained ONLY when the slot
 * name contains the aircraft's own ID — preventing cross-aircraft contamination.
 * They are classified as 'unclassified' and must be displayed with a pending badge.
 *
 * A null result MUST render a MediaPending placeholder — never a generic
 * aviation stock photo from a different aircraft.
 */

import type { ShowroomAircraft, MediaZone, PhotoTier } from './showroom-data';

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
  Seating:         ['Seating', 'Cabin', 'Main Cabin'],
  Baggage:         ['Baggage'],
  'Forward Cabin': ['Forward Cabin', 'Cabin'],
  'Aft Cabin':     ['Aft Cabin', 'Cabin'],
  'Main Cabin':    ['Main Cabin', 'Cabin'],
  'Private Suite': ['Private Suite', 'Aft Cabin'],
  Dining:          ['Dining', 'Cabin'],
  Hero:            ['Exterior'],
  Interior:        ['Cabin', 'Main Cabin', 'Forward Cabin'],
};

// ─── Internal helpers ─────────────────────────────────────────────────────────

function tierToLabel(tier: PhotoTier): MediaAssetLabel {
  if (tier === 'verified')  return 'manufacturer-verified';
  if (tier === 'reference') return 'manufacturer-reference';
  return 'generic-stock';
}

function provenanceNoteFor(label: MediaAssetLabel, source?: string): string {
  switch (label) {
    case 'manufacturer-verified':  return `Manufacturer-authorized photography${source ? ` — ${source}` : ''}`;
    case 'manufacturer-reference': return `Model-specific reference image${source ? ` — ${source}` : ''} — usage rights pending`;
    case 'ai-generated':           return 'AI-generated illustration — not an authentic photograph';
    case 'generic-stock':          return `Generic aviation stock photography${source ? ` — ${source}` : ''} — not model-specific`;
    case 'unclassified':           return 'Provenance unverified — pending classification';
  }
}

/**
 * Validate a zone against D022 P1 enforcement rules.
 * Returns a ResolvedMedia when the zone passes all checks, or null.
 *
 * Enforcement:
 * - zone.available must be true
 * - zone.slot must be present
 * - photoClassification must be present
 * - usagePermission must be 'confirmed'
 */
function validateZone(zone: MediaZone): ResolvedMedia | null {
  if (!zone.available || !zone.slot) return null;

  const pc = zone.photoClassification;
  if (!pc) {
    // No classification — cannot confirm identity or rights. Reject.
    return null;
  }
  if (pc.usagePermission !== 'confirmed') {
    // Usage rights not confirmed — do not serve to customer-facing surfaces.
    return null;
  }

  const label = tierToLabel(pc.tier);
  return {
    url: `/airo-assets/images/${zone.slot}`,
    label,
    provenanceNote: provenanceNoteFor(label, pc.source),
  };
}

// ─── Core resolver ────────────────────────────────────────────────────────────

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
    const zone = aircraft.mediaZones.find((z: MediaZone) => z.zone === name);
    if (!zone) continue;
    const resolved = validateZone(zone);
    if (resolved) return resolved;
  }

  // Legacy slot fallback — only for Hero and Interior, only when the slot name
  // contains the aircraft's own ID (prevents cross-aircraft contamination).
  // Classified as 'unclassified' — must display a pending badge.
  if (category === 'Hero' && aircraft.heroSlot?.includes(aircraft.id)) {
    return {
      url: `/airo-assets/images/${aircraft.heroSlot}`,
      label: 'unclassified',
      provenanceNote: provenanceNoteFor('unclassified'),
    };
  }
  if (category === 'Interior' && aircraft.interiorSlot?.includes(aircraft.id)) {
    return {
      url: `/airo-assets/images/${aircraft.interiorSlot}`,
      label: 'unclassified',
      provenanceNote: provenanceNoteFor('unclassified'),
    };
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

/**
 * Resolve the cabin passenger experience image for a specific gender/position.
 * Uses the aircraft-specific unified scene (passenger already inside the correct
 * cabin) when available. Returns null when not yet generated — callers MUST
 * render a placeholder.
 *
 * Passenger scenes are AI-generated illustrations and are labeled accordingly.
 */
export function resolvePassengerScene(
  aircraft: ShowroomAircraft,
  gender: 'female' | 'male',
  position: 'seated' | 'standing',
): string | null {
  const ps = aircraft.cabinPassengerSlots;
  if (!ps) return null;

  let slot: string | null | undefined;
  if (gender === 'female' && position === 'seated')   slot = ps.femaleSeated;
  if (gender === 'male'   && position === 'seated')   slot = ps.maleSeated;
  if (gender === 'female' && position === 'standing') slot = ps.femaleStanding;
  if (gender === 'male'   && position === 'standing') slot = ps.maleStanding;

  return slot ? `/airo-assets/images/${slot}` : null;
}

/**
 * Resolve the cabin environment background (empty cabin, no passenger).
 * Used as the cross-section diagram background and as a fallback when no
 * unified passenger scene is available.
 */
export function resolveCabinEnv(aircraft: ShowroomAircraft): string | null {
  if (aircraft.cabinEnvSlot) {
    return `/airo-assets/images/${aircraft.cabinEnvSlot}`;
  }
  return resolveAircraftMediaUrl(aircraft, 'Cabin');
}

/**
 * Check whether a media zone has a verified, available image that passes
 * D022 P1 enforcement (classification present + usage confirmed).
 */
export function isZoneAvailable(zone: MediaZone | undefined): zone is MediaZone & { slot: string } {
  if (!zone || !zone.available || !zone.slot) return false;
  const pc = zone.photoClassification;
  if (!pc) return false;
  return pc.usagePermission === 'confirmed';
}

/**
 * Find a zone by name from an aircraft's mediaZones array.
 */
export function findZone(aircraft: ShowroomAircraft, zoneName: string): MediaZone | undefined {
  return aircraft.mediaZones.find((z: MediaZone) => z.zone === zoneName);
}

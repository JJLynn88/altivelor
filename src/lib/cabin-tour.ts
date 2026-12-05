/**
 * Cabin tour data (Directive 055 / issue #29): one resolver for the zones, configurations and imagery that every
 * tour surface reads. Only aircraft with a registered scene set get a multi-zone tour; every other aircraft gets a
 * single-zone tour built from its own exact-model cabin illustration. Scenes are never shared between models.
 *
 * None of these scenes is a genuine 360-degree panorama or a photograph of a real aircraft. They are flat original
 * concept stills, and the viewer says so. `panoramaUrl` exists for licensed OEM panoramas and is unset for all aircraft.
 */
import type { ShowroomAircraft } from './showroom-data';
import { cabinAsset, type ClassifiedAsset } from './aircraft-assets';

export interface TourHotspot {
  /** Zone this hotspot navigates to. */
  to: string;
  label: string;
  /** Position inside the image, in percent. */
  x: number;
  y: number;
}

export interface TourZone {
  id: string;
  label: string;
  image: string;
  /** Where the zone sits along the cabin, as fractions of cabin length (0 = forward, 1 = aft). */
  from: number;
  to: number;
  hotspots: TourHotspot[];
}

export interface TourConfig {
  id: string;
  label: string;
  description: string;
  /** Zone ids present in this configuration, forward to aft. */
  zones: string[];
  /** Only set when sourced; never estimated. */
  passengers?: number;
  sleepingBerths?: number;
  sourced: boolean;
}

export interface TourDefinition {
  aircraftId: string;
  zones: TourZone[];
  configs: TourConfig[];
  /** Licensed OEM panorama, when one exists and is authorised. Unset everywhere today. */
  panoramaUrl?: string;
  caption: string;
}

const DIR = '/media/cabins';

const G650ER: TourDefinition = {
  aircraftId: 'g650er',
  caption: 'Concept scenes of a large-cabin interior. Not photography of a Gulfstream G650ER and not verified to its exact interior.',
  zones: [
    { id: 'forward-lounge', label: 'Forward lounge', image: `${DIR}/g650er/forward-lounge.jpg`, from: 0, to: 0.28, hotspots: [{ to: 'dining', label: 'Continue to dining', x: 49, y: 40 }] },
    { id: 'dining', label: 'Dining & conference', image: `${DIR}/g650er/dining.jpg`, from: 0.28, to: 0.5, hotspots: [{ to: 'galley', label: 'Continue to galley', x: 24, y: 30 }, { to: 'forward-lounge', label: 'Back to forward lounge', x: 86, y: 52 }] },
    { id: 'galley', label: 'Galley', image: `${DIR}/g650er/galley.jpg`, from: 0.5, to: 0.64, hotspots: [{ to: 'aft-lounge', label: 'Continue to aft lounge', x: 59, y: 34 }, { to: 'dining', label: 'Back to dining', x: 8, y: 62 }] },
    { id: 'aft-lounge', label: 'Aft lounge', image: `${DIR}/g650er/aft-lounge.jpg`, from: 0.64, to: 1, hotspots: [{ to: 'galley', label: 'Back to galley', x: 62, y: 36 }] },
    { id: 'stateroom', label: 'Aft stateroom', image: `${DIR}/g650er/stateroom.jpg`, from: 0.64, to: 1, hotspots: [{ to: 'galley', label: 'Back to galley', x: 24, y: 40 }] },
  ],
  configs: [
    { id: 'standard', label: 'Standard (concept layout)', description: 'Forward lounge, dining, galley and aft lounge. Seating count follows the published typical figure.', zones: ['forward-lounge', 'dining', 'galley', 'aft-lounge'], sourced: false },
    { id: 'stateroom', label: 'Aft stateroom (concept layout)', description: 'Replaces the aft lounge with a stateroom. Capacity for this layout has not been sourced.', zones: ['forward-lounge', 'dining', 'galley', 'stateroom'], sourced: false },
  ],
};

const TOURS: Record<string, TourDefinition> = { g650er: G650ER };

export const hasFullTour = (aircraftId: string) => aircraftId in TOURS;

export interface ResolvedTour {
  definition: TourDefinition;
  /** True when this aircraft only has a single fallback illustration instead of a multi-zone tour. */
  single: boolean;
  fallback: ClassifiedAsset | null;
}

/** The tour for an aircraft: its registered scenes, or a single zone from its own cabin illustration. Never another model's. */
export function resolveTour(aircraft: ShowroomAircraft): ResolvedTour | null {
  const registered = TOURS[aircraft.id];
  if (registered) return { definition: registered, single: false, fallback: null };
  const fallback = cabinAsset(aircraft);
  if (!fallback) return null;
  return {
    single: true,
    fallback,
    definition: {
      aircraftId: aircraft.id,
      caption: 'Original cabin illustration for this model. Not photography and not a 360-degree panorama.',
      zones: [{ id: 'cabin', label: 'Cabin', image: fallback.url, from: 0, to: 1, hotspots: [] }],
      configs: [{ id: 'typical', label: 'Typical configuration', description: 'As published for the model.', zones: ['cabin'], passengers: aircraft.typicalSeats, ...(aircraft.sleepingBerths != null ? { sleepingBerths: aircraft.sleepingBerths } : {}), sourced: true }],
    },
  };
}

export function zonesForConfig(def: TourDefinition, configId: string): TourZone[] {
  const config = def.configs.find((c) => c.id === configId) ?? def.configs[0]!;
  return config.zones.map((id) => def.zones.find((z) => z.id === id)).filter((z): z is TourZone => Boolean(z));
}

/** Clamp a requested zone/config (from a deep link) to something that exists, so reloads never land on a blank view. */
export function normaliseSelection(def: TourDefinition, configId?: string | null, zoneId?: string | null) {
  const config = def.configs.find((c) => c.id === configId) ?? def.configs[0]!;
  const zones = zonesForConfig(def, config.id);
  const zone = zones.find((z) => z.id === zoneId) ?? zones[0]!;
  return { config, zones, zone };
}

export const stepZone = (zones: TourZone[], currentId: string, delta: 1 | -1): TourZone => {
  const index = Math.max(0, zones.findIndex((z) => z.id === currentId));
  return zones[(index + delta + zones.length) % zones.length]!;
};

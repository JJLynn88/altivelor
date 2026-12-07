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
import { autoLayout, buildPlan, type Plan, type Segment } from './cabin-layout';
import { requirePublicationApproval } from './demo-mode';

export interface TourHotspot { to: string; label: string; x: number; y: number }

export interface TourZone {
  id: string;
  label: string;
  image: string;
  hotspots: TourHotspot[];
  /** Forward passage in the displayed image, in percent from the top-left. */
  forwardMarker?: { x: number; y: number };
  technicalOnly?: boolean;
}

export interface TourConfig {
  id: string;
  label: string;
  description: string;
  segments: Segment[];
  /** Flight-deck scene id, drawn forward of the cabin when present. */
  cockpitZone?: string;
  /** Illustrative window stations, measured as fractions of cabin length. */
  windowPositions?: number[];
  /** Related views outside the passenger cabin plan. */
  supplementalZones?: string[];
  /** The plan depicts only the seating shown in the supplied references. */
  partialSeating?: boolean;
  /** True only when capacity is taken from a manufacturer source; every bespoke layout here is a concept. */
  sourced: boolean;
}

export interface TourDefinition {
  aircraftId: string;
  zones: TourZone[];
  configs: TourConfig[];
  /** Licensed OEM panorama, when one exists and is authorised. Unset everywhere today. */
  panoramaUrl?: string;
  caption: string;
  guided?: boolean;
  defaultZone?: string;
}

const DIR = '/media/cabins';
const scene = (aircraft: string, id: string, label: string, forwardMarker?: TourZone['forwardMarker']): TourZone => ({ id, label, image: `${DIR}/${aircraft}/${id}.jpg`, hotspots: [], forwardMarker });
const CONCEPT_NOTE = 'Concept scenes in the style of this model. Not photography of a specific aircraft and not verified to its exact interior.';

const CJ4_DIVAN_LAYOUT: TourConfig = {
  id: 'forward-divan',
  label: 'Forward divan and club',
  sourced: false,
  description: 'Illustrative layout based on a documented CJ4 configuration. A forward two-place side-facing divan sits opposite a refreshment cabinet, followed by four club seats, two forward-facing aft seats and a lavatory. Gen2 interiors vary by aircraft.',
  segments: [
    { kind: 'divan', len: .23, count: 2, oppositeCabinet: 'Refreshment cabinet' },
    { kind: 'club', len: .39, count: 2, zone: 'cabin' },
    { kind: 'club', len: .21, count: 1, firstRowFacing: 'forward' },
    { kind: 'lav', len: .17 },
  ],
};

const TOURS: Record<string, TourDefinition> = {
  g650er: {
    aircraftId: 'g650er', caption: CONCEPT_NOTE,
    zones: [scene('g650er', 'galley', 'Galley'), scene('g650er', 'forward-lounge', 'Forward lounge'), scene('g650er', 'aft-lounge', 'Aft lounge'), scene('g650er', 'stateroom', 'Aft stateroom')],
    configs: [
      { id: 'standard', label: 'Four living areas', description: 'Galley, club lounge, dining and aft lounge with a divan.', sourced: false, segments: [{ kind: 'galley', len: 0.1, zone: 'galley' }, { kind: 'club', len: 0.28, zone: 'forward-lounge', count: 3 }, { kind: 'dining', len: 0.22, count: 4 }, { kind: 'divan', len: 0.28, zone: 'aft-lounge', count: 3, chairs: 1 }, { kind: 'lav', len: 0.12 }] },
      { id: 'stateroom', label: 'Aft stateroom', description: 'Replaces the aft lounge with a stateroom and shower.', sourced: false, segments: [{ kind: 'galley', len: 0.1, zone: 'galley' }, { kind: 'club', len: 0.22, zone: 'forward-lounge', count: 2 }, { kind: 'dining', len: 0.22, count: 4 }, { kind: 'suite', len: 0.3, zone: 'stateroom' }, { kind: 'shower', len: 0.16 }] },
    ],
  },
  g700: {
    aircraftId: 'g700', caption: CONCEPT_NOTE,
    guided: true,
    zones: [
      scene('g700', 'forward-lounge', 'Forward club lounge', { x: 51, y: 39 }),
      { ...scene('g700', 'dining', 'Dining & conference'), technicalOnly: true },
      scene('g700', 'aft-lounge', 'Aft lounge'),
      scene('g700', 'master-suite', 'Master suite'),
    ],
    configs: [
      { id: 'four-living', label: 'Lounge and divan', description: 'A four-seat club leads to the dining area and the aft divan lounge with two individual chairs.', sourced: false, segments: [{ kind: 'galley', len: 0.1 }, { kind: 'club', len: 0.26, zone: 'forward-lounge', count: 2 }, { kind: 'dining', len: 0.2, zone: 'dining', count: 4 }, { kind: 'divan', len: 0.3, zone: 'aft-lounge', count: 4, chairs: 2 }, { kind: 'lav', len: 0.14 }] },
      { id: 'master', label: 'Master suite', description: 'Replaces the aft lounge with a master suite and shower.', sourced: false, segments: [{ kind: 'galley', len: 0.1 }, { kind: 'club', len: 0.22, zone: 'forward-lounge', count: 2 }, { kind: 'dining', len: 0.2, zone: 'dining', count: 4 }, { kind: 'suite', len: 0.28, zone: 'master-suite' }, { kind: 'shower', len: 0.2 }] },
    ],
  },
  g800: {
    aircraftId: 'g800',
    caption: CONCEPT_NOTE,
    guided: true,
    zones: [
      scene('g800', 'galley', 'Forward galley', { x: 49, y: 49 }),
      scene('g800', 'club-lounge', 'Forward club lounge', { x: 50, y: 46 }),
      scene('g800', 'dining', 'Dining & conference', { x: 77, y: 43 }),
      scene('g800', 'aft-lounge', 'Aft divan lounge'),
    ],
    configs: [{
      id: 'club-dining-divan',
      label: 'Club, dining and divan',
      description: 'A forward galley leads to four opposing club seats, a side conference table with a clear aisle, and an aft lounge with a divan.',
      sourced: false,
      segments: [
        { kind: 'galley', len: 0.14, zone: 'galley' },
        { kind: 'club', len: 0.24, zone: 'club-lounge', count: 2 },
        { kind: 'dining', len: 0.23, zone: 'dining', count: 4, sideConference: true },
        { kind: 'divan', len: 0.27, zone: 'aft-lounge', count: 4, chairs: 2 },
        { kind: 'lav', len: 0.12 },
      ],
    }],
  },
  'citation-cj4-gen2': {
    aircraftId: 'citation-cj4-gen2',
    caption: 'Original Altivelor concepts based on the supplied CJ4 Gen2 references. The graphite seat detail is cropped from the same cabin image.',
    defaultZone: 'club',
    zones: [
      scene('citation-cj4-gen2', 'club', 'Graphite passenger cabin'),
      scene('citation-cj4-gen2', 'seat-detail', 'Graphite seat detail'),
      { id: 'divan-plan', label: 'Forward divan floor plan', image: '', hotspots: [], technicalOnly: true },
    ],
    configs: [
      {
        id: 'graphite-seven', label: 'Forward side seat and club', sourced: false, partialSeating: true,
        description: 'The supplied plan shows one side-facing forward seat, a four-seat club and a separate forward-facing aft pair.',
        segments: [
          { kind: 'single-seat', len: .21, oppositeCabinet: 'Refreshment cabinet', planLabel: 'Forward side-facing seat' },
          { kind: 'club', len: .40, count: 2, zone: 'club', alternateZones: ['seat-detail'] },
          { kind: 'club', len: .23, count: 1, firstRowFacing: 'forward', planLabel: 'Aft seats' },
          { kind: 'lav', len: .16 },
        ],
      },
      {
        ...CJ4_DIVAN_LAYOUT, supplementalZones: ['divan-plan'],
        segments: CJ4_DIVAN_LAYOUT.segments.map(segment => segment.zone === 'cabin' ? { ...segment, zone: undefined } : segment),
      },
    ],
  },
  'tbm-980': {
    aircraftId: 'tbm-980',
    caption: 'Original Altivelor artwork based on the supplied TBM 980 references. Layouts are illustrative interpretations of Daher’s configurations.',
    defaultZone: 'club',
    zones: [
      scene('tbm-980', 'club', 'Passenger cabin'),
      { id: 'layout', label: 'Configuration floor plan', image: '', hotspots: [], technicalOnly: true },
    ],
    configs: [
      {
        id: 'club', label: 'Club seating', sourced: false,
        description: 'Four facing passenger seats with a sidewall table and aft storage.',
        segments: [{ kind: 'club', len: .73, zone: 'club', count: 2, sidewallTables: 'port' }, { kind: 'baggage', len: .27 }],
      },
      {
        id: 'commuter', label: 'Commuter', sourced: false, supplementalZones: ['layout'],
        description: 'Two forward-facing passenger pairs with aft storage.',
        segments: [
          { kind: 'club', len: .36, count: 1, firstRowFacing: 'forward' },
          { kind: 'club', len: .37, count: 1, firstRowFacing: 'forward' },
          { kind: 'baggage', len: .27 },
        ],
      },
      {
        id: 'extended-storage', label: 'Extended large storage', sourced: false, supplementalZones: ['layout'],
        description: 'A forward cabinet replaces the left intermediate seat. One intermediate seat and two rear seats remain.',
        segments: [
          { kind: 'single-seat', len: .36, firstRowFacing: 'aft', oppositeCabinet: 'Storage cabinet' },
          { kind: 'club', len: .37, count: 1, firstRowFacing: 'forward' },
          { kind: 'baggage', len: .27 },
        ],
      },
      {
        id: 'large-storage', label: 'Four seats with large storage', sourced: false, supplementalZones: ['layout'],
        description: 'Two cockpit seats and two forward-facing passenger seats, with the rear cabin reserved for storage.',
        segments: [{ kind: 'club', len: .36, count: 1, firstRowFacing: 'forward' }, { kind: 'baggage', len: .64 }],
      },
      {
        id: 'elite-privacy', label: 'Elite Privacy compartment', sourced: false, supplementalZones: ['layout'],
        description: 'Two forward-facing passenger seats and an optional quick-change aft lavatory compartment.',
        segments: [
          { kind: 'club', len: .36, count: 1, firstRowFacing: 'forward' },
          { kind: 'lav', len: .37, planLabel: 'Elite Privacy compartment' },
          { kind: 'baggage', len: .27 },
        ],
      },
    ],
  },
  'tbm-960': {
    aircraftId: 'tbm-960',
    caption: 'Original Altivelor concept views based on the supplied TBM 960 references. The cabin arrangement is illustrative.',
    guided: true,
    defaultZone: 'club',
    zones: [
      scene('tbm-960', 'flight-deck', 'Flight deck'),
      scene('tbm-960', 'club', 'Passenger cabin', { x: 50, y: 44 }),
      scene('tbm-960', 'aft-seats', 'Aft seat detail'),
    ],
    configs: [{
      id: 'club',
      label: 'Four-seat club',
      sourced: false,
      partialSeating: true,
      description: 'Behind the cockpit, two aft-facing passenger seats face the two forward-facing rear seats. The aft detail shows the same rear pair.',
      cockpitZone: 'flight-deck',
      segments: [{ kind: 'club', len: 1, zone: 'club', alternateZones: ['aft-seats'], count: 2 }],
    }],
  },
  'vision-jet-sf50': {
    aircraftId: 'vision-jet-sf50',
    caption: 'Altivelor concept views based on supplied Vision Jet G2+ references. Seating and equipment vary by aircraft.',
    guided: true,
    defaultZone: 'club',
    zones: [
      scene('vision-jet-sf50', 'flight-deck', 'Flight deck'),
      scene('vision-jet-sf50', 'club', 'Rear passenger seats'),
      scene('vision-jet-sf50', 'tables', 'Passenger tables extended'),
      scene('vision-jet-sf50', 'baggage', 'Exterior baggage compartment'),
    ],
    configs: [{
      id: 'rear-passenger-pair',
      label: 'Rear passenger pair',
      description: 'The plan highlights the two seats shown in the photos. The table view shows the same pair with both trays deployed. The baggage compartment is accessed from outside the aircraft.',
      sourced: false,
      cockpitZone: 'flight-deck',
      supplementalZones: ['baggage'],
      partialSeating: true,
      segments: [
        { kind: 'club', len: .54, planLabel: 'Forward cabin' },
        { kind: 'club', len: .46, count: 1, firstRowFacing: 'forward', zone: 'club', alternateZones: ['tables'] },
      ],
    }],
  },
  'pc-12-ngx': {
    aircraftId: 'pc-12-ngx',
    defaultZone: 'club',
    caption: 'Altivelor concept imagery based on supplied PC-12 NGX references. Cabin fit and equipment vary by aircraft.',
    guided: true,
    zones: [
      scene('pc-12-ngx', 'flight-deck', 'Flight deck'),
      scene('pc-12-ngx', 'entry', 'Forward airstair entry'),
      scene('pc-12-ngx', 'club', 'Executive club cabin', { x: 47, y: 47 }),
      scene('pc-12-ngx', 'tables', 'Club tables extended', { x: 52, y: 44 }),
      scene('pc-12-ngx', 'aft', 'Aft seats looking forward'),
    ],
    configs: [{
      id: 'executive-six',
      windowPositions: [.25, .42, .60, .78],
      label: 'Six-seat executive cabin',
      description: 'A forward airstair entry opens into a four-seat club with two sidewall foldout tables. Two forward-facing seats sit behind the club, ahead of the aft baggage area. This is an illustrative layout based on the supplied references.',
      sourced: false,
      cockpitZone: 'flight-deck',
      segments: [
        { kind: 'entry', len: .18, zone: 'entry' },
        { kind: 'club', len: .45, count: 2, zone: 'club', alternateZones: ['tables'], sidewallTables: true },
        { kind: 'club', len: .22, count: 1, firstRowFacing: 'forward', zone: 'aft', planLabel: 'Aft seats' },
        { kind: 'baggage', len: .15 },
      ],
    }],
  },
  'citation-xls-gen2': {
    aircraftId: 'citation-xls-gen2',
    caption: CONCEPT_NOTE,
    guided: true,
    zones: [
      scene('citation-xls-gen2', 'entry', 'Entry and forward divan'),
      scene('citation-xls-gen2', 'club', 'Main passenger cabin'),
      scene('citation-xls-gen2', 'lavatory', 'Aft lavatory'),
    ],
    configs: [{
      id: 'forward-divan',
      label: 'Forward divan and club',
      description: 'A forward side-facing divan leads to four club seats, two forward-facing aft seats and the private lavatory. Illustrative arrangement.',
      sourced: false,
      segments: [
        { kind: 'divan', len: .23, count: 2, zone: 'entry' },
        { kind: 'club', len: .39, count: 2, zone: 'club' },
        { kind: 'club', len: .21, count: 1, firstRowFacing: 'forward' },
        { kind: 'lav', len: .17, zone: 'lavatory' },
      ],
    }],
  },
  'global-7500': {
    aircraftId: 'global-7500',
    caption: 'Altivelor concept views inspired by the supplied Global 7500 references. Furnishings and equipment vary by aircraft.',
    guided: true,
    defaultZone: 'club-lounge',
    zones: [
      scene('global-7500', 'flight-deck', 'Flight deck'),
      scene('global-7500', 'galley', 'Forward galley', { x: 63, y: 48 }),
      scene('global-7500', 'club-lounge', 'Forward club suite', { x: 50, y: 48 }),
      scene('global-7500', 'dining', 'Side conference suite', { x: 53, y: 46 }),
      scene('global-7500', 'entertainment', 'Divan and entertainment suite', { x: 49, y: 46 }),
      scene('global-7500', 'master-suite', 'Private stateroom', { x: 49, y: 47 }),
      scene('global-7500', 'lavatory', 'Aft lavatory'),
    ],
    configs: [
      {
        id: 'master',
        label: 'Four suites with private stateroom',
        description: 'Forward galley, four-seat club, side conference table, divan opposite the screen, and a private side berth with a chair. The aft lavatory is shown separately.',
        sourced: false,
        partialSeating: true,
        cockpitZone: 'flight-deck',
        segments: [
          { kind: 'galley', len: .13, zone: 'galley' },
          { kind: 'club', len: .18, count: 2, zone: 'club-lounge', sidewallTables: 'port' },
          { kind: 'dining', len: .19, count: 4, zone: 'dining', sideConference: true },
          { kind: 'divan', len: .18, count: 3, zone: 'entertainment', oppositeCabinet: 'Media console' },
          { kind: 'suite', len: .22, chairs: 1, berths: 1, zone: 'master-suite' },
          { kind: 'lav', len: .10, zone: 'lavatory' },
        ],
      },
      {
        id: 'four-living',
        label: 'Club, conference and entertainment',
        description: 'Explore the shared forward suites and an extended entertainment area with a divan and media console.',
        sourced: false,
        partialSeating: true,
        cockpitZone: 'flight-deck',
        segments: [
          { kind: 'galley', len: .13, zone: 'galley' },
          { kind: 'club', len: .21, count: 2, zone: 'club-lounge', sidewallTables: 'port' },
          { kind: 'dining', len: .22, count: 4, zone: 'dining', sideConference: true },
          { kind: 'divan', len: .34, count: 3, zone: 'entertainment', oppositeCabinet: 'Media console' },
          { kind: 'lav', len: .10, zone: 'lavatory' },
        ],
      },
    ],
  },
  'falcon-10x': {
    aircraftId: 'falcon-10x', caption: CONCEPT_NOTE,
    zones: [scene('falcon-10x', 'galley', 'Galley'), scene('falcon-10x', 'lounge', 'Lounge'), scene('falcon-10x', 'dining', 'Dining & conference'), scene('falcon-10x', 'master-suite', 'Master suite')],
    configs: [
      { id: 'lounge', label: 'Lounge and club', description: 'Wide lounge, dining and an aft club area.', sourced: false, segments: [{ kind: 'galley', len: 0.08, zone: 'galley' }, { kind: 'divan', len: 0.26, zone: 'lounge', count: 3, chairs: 3 }, { kind: 'dining', len: 0.18, zone: 'dining', count: 4 }, { kind: 'club', len: 0.28, count: 3 }, { kind: 'crew', len: 0.12 }, { kind: 'lav', len: 0.08 }] },
      { id: 'master', label: 'Master suite', description: 'Replaces the aft club area with a master suite and shower.', sourced: false, segments: [{ kind: 'galley', len: 0.08, zone: 'galley' }, { kind: 'divan', len: 0.26, zone: 'lounge', count: 3, chairs: 3 }, { kind: 'dining', len: 0.18, zone: 'dining', count: 4 }, { kind: 'suite', len: 0.3, zone: 'master-suite' }, { kind: 'shower', len: 0.18 }] },
    ],
  },
  'citation-latitude': {
    aircraftId: 'citation-latitude', caption: CONCEPT_NOTE,
    zones: [scene('citation-latitude', 'galley', 'Refreshment centre'), scene('citation-latitude', 'club-cabin', 'Club cabin'), scene('citation-latitude', 'aft-cabin', 'Aft cabin and divan')],
    configs: [
      { id: 'club-divan', label: 'Club and divan', description: 'Four club seats forward and an aft divan with two chairs.', sourced: false, segments: [{ kind: 'galley', len: 0.13, zone: 'galley' }, { kind: 'club', len: 0.32, zone: 'club-cabin', count: 2 }, { kind: 'divan', len: 0.38, zone: 'aft-cabin', count: 3, chairs: 2 }, { kind: 'lav', len: 0.17 }] },
    ],
  },
  'king-air-360': {
    aircraftId: 'king-air-360', caption: CONCEPT_NOTE,
    zones: [scene('king-air-360', 'flight-deck', 'Forward refreshment center and flight deck'), scene('king-air-360', 'club-cabin', 'Club cabin'), scene('king-air-360', 'aft-cabin', 'Aft belted lavatory')],
    configs: [
      { id: 'double-club', label: 'Double club', description: 'A forward refreshment center sits at the cockpit entrance. Writing tables stow in the club sidewalls. Two four-seat clubs lead to a private aft compartment with a single side-facing belted lavatory seat. The plan counts the eight club seats.', sourced: false, cockpitZone: 'flight-deck', segments: [
        { kind: 'refreshment', len: 0.12 },
        { kind: 'club', len: 0.36, zone: 'club-cabin', count: 2, sidewallTables: 'port' },
        { kind: 'club', len: 0.36, count: 2 },
        { kind: 'lav', len: 0.16, zone: 'aft-cabin' },
      ] },
    ],
  },
};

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
  if (registered && !requirePublicationApproval()) {
    // Adjacent-area hotspots are generated from the order of each configuration, so navigation is consistent everywhere.
    return { definition: withHotspots(registered), single: false, fallback: null };
  }
  const fallback = cabinAsset(aircraft);
  if (!fallback) return null;
  return {
    single: true,
    fallback,
    definition: {
      aircraftId: aircraft.id,
      caption: 'Original cabin illustration for this model. Not photography and not a 360-degree panorama.',
      zones: [{ id: 'cabin', label: 'Cabin', image: fallback.url, hotspots: [] }],
      configs: aircraft.id === 'citation-cj4-gen2' ? [CJ4_DIVAN_LAYOUT] : aircraft.id === 'hondajet-elite-ii' ? [{
        id: 'executive-club', label: 'Executive club', sourced: false,
        description: 'Four opposing seats in the main club area. Additional passenger positions vary by configuration.',
        segments: [{ kind: 'galley', len: .16 }, { kind: 'club', len: .67, count: 2, zone: 'cabin' }, { kind: 'lav', len: .17 }],
      }] : aircraft.id === 'phenom-300e' ? [{
        id: 'executive-seven',
        label: 'Seven-seat executive cabin',
        description: 'An individual forward seat sits ahead of a four-seat club with sidewall tables. A separate forward-facing pair sits behind the club, with a lavatory at the rear.',
        sourced: false,
        segments: [
          { kind: 'galley', len: .10 },
          { kind: 'single-seat', len: .15, firstRowFacing: 'aft', planLabel: 'Forward seat' },
          { kind: 'club', len: .37, count: 2, zone: 'cabin', sidewallTables: 'port' },
          { kind: 'club', len: .22, count: 1, firstRowFacing: 'forward', planLabel: 'Aft seats' },
          { kind: 'lav', len: .16 },
        ],
      }] : aircraft.id === 'king-air-260' ? [{
        id: 'executive-seven',
        label: 'Seven-seat executive cabin',
        description: 'The reference shows three pairs of individual seats, one side-facing aft seat and baggage space behind the seating. This is an illustrative arrangement.',
        sourced: false,
        windowPositions: [.10, .23, .37, .50, .63],
        segments: [
          { kind: 'club', len: .21, count: 1, firstRowFacing: 'forward', planLabel: 'Forward seats' },
          { kind: 'club', len: .43, count: 2, zone: 'cabin' },
          { kind: 'single-seat', len: .15, planLabel: 'Side seat' },
          { kind: 'baggage', len: .21 },
        ],
      }] : aircraft.id === 'king-air-360er' ? [{
        id: 'double-club', label: 'Executive double club', sourced: false,
        description: 'Eight individual passenger seats in two facing clubs, with sidewall tables and a private aft lavatory.',
        segments: [
          { kind: 'galley', len: .10 },
          { kind: 'club', len: .38, zone: 'cabin', count: 2 },
          { kind: 'club', len: .38, count: 2 },
          { kind: 'lav', len: .14 },
        ],
      }] : (aircraft.id === 'tbm-960' || aircraft.id === 'piper-m600') ? [{
        id: 'club', label: 'Four-seat club', sourced: false,
        description: 'Behind the cockpit, two aft-facing seats face the two forward-facing rear seats.',
        segments: [{ kind: 'club', len: 1, zone: 'cabin', count: 2 }],
      }] : aircraft.id === 'hawker-900xp' ? [{
        id: 'club-divan', label: 'Club and divan', sourced: false,
        description: 'Illustrative eight-seat layout based on Hawker 900XP serial 019: forward four-place club and an aft three-place divan opposite one seat.',
        segments: [
          { kind: 'galley', len: .13 },
          { kind: 'club', len: .39, zone: 'cabin', count: 2 },
          { kind: 'divan', len: .36, count: 3, chairs: 1 },
          { kind: 'lav', len: .12 },
        ],
      }] : [{ id: 'typical', label: 'Typical seating', description: `Plain plan from the published typical seating of ${aircraft.typicalSeats}. Bespoke layouts are not yet drawn for this model.`, sourced: false, segments: autoLayout(aircraft.typicalSeats) }],
    },
  };
}

function withHotspots(def: TourDefinition): TourDefinition {
  return { ...def, zones: def.zones.map((z) => ({ ...z, hotspots: [] })) };
}

/** Ordered scene ids a configuration can show, forward to aft. */
export function configZoneIds(config: TourConfig): string[] {
  const ids = [...(config.cockpitZone ? [config.cockpitZone] : []), ...config.segments.flatMap((s) => [...(s.zone ? [s.zone] : []), ...(s.alternateZones ?? [])]), ...(config.supplementalZones ?? [])];
  return [...new Set(ids)];
}

export function zonesForConfig(def: TourDefinition, configId: string): TourZone[] {
  const config = def.configs.find((c) => c.id === configId) ?? def.configs[0]!;
  return configZoneIds(config).map((id) => def.zones.find((z) => z.id === id)).filter((z): z is TourZone => Boolean(z));
}

/** Computed plan for a configuration at the aircraft's sourced cabin dimensions. */
export const planFor = (aircraft: ShowroomAircraft, config: TourConfig): Plan => buildPlan(aircraft.cabinLengthIn, aircraft.cabinWidthIn, config.segments, config.cockpitZone, config.windowPositions);

/** Clamp a requested zone/config (from a deep link) to something that exists, so reloads never land on a blank view. */
export function normaliseSelection(def: TourDefinition, configId?: string | null, zoneId?: string | null) {
  const config = def.configs.find((c) => c.id === configId) ?? def.configs[0]!;
  const zones = zonesForConfig(def, config.id);
  const zone = zones.find((z) => z.id === zoneId) ?? zones.find((z) => z.id === def.defaultZone) ?? zones[0]!;
  return { config, zones, zone };
}

export const stepZone = (zones: TourZone[], currentId: string, delta: 1 | -1): TourZone => {
  const index = Math.max(0, zones.findIndex((z) => z.id === currentId));
  return zones[(index + delta + zones.length) % zones.length]!;
};

/** Guided tours stop at the ends of the current floor plan. */
export function adjacentZone(zones: TourZone[], index: number, delta: 1 | -1, guided = false): TourZone | undefined {
  if (zones.length < 2) return undefined;
  return guided ? zones[index + delta] : stepZone(zones, zones[index]!.id, delta);
}

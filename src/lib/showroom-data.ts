import { AUDIT_DATE, SPEC_FIELDS, VERIFIED_SPECS } from './aircraft-spec-reference';
/**
 * Altivelor Virtual Showroom -- Aircraft Cabin Data
 * Dimensions sourced from manufacturer published specifications.
 * All measurements are approximate and subject to configuration.
 *
 * IMPORTANT: Acquisition cost and operating cost figures are indicative
 * estimates only. They are not offers, appraisals or operator quotations.
 * Actual costs depend on aircraft age, condition, configuration, operator,
 * utilisation and market conditions at time of transaction.
 */

export type CabinClass =
  | 'Turboprop'
  | 'Light Jet'
  | 'Midsize Jet'
  | 'Super Midsize Jet'
  | 'Large Cabin Jet'
  | 'Ultra Long Range';

export type FeatureLevel = 'standard' | 'available' | 'not-available';

export interface CabinFeatures {
  fullStandingHeight: FeatureLevel;
  flatBedSleeping: FeatureLevel;
  standaloneGalley: FeatureLevel;
  privateLavatory: FeatureLevel;
  showerOnboard: FeatureLevel;
  satcomWifi: FeatureLevel;
  entertainmentSystem: FeatureLevel;
  separateCrew: FeatureLevel;
  dualZone: FeatureLevel;
  baggageInFlight: FeatureLevel;
}

/** Structured media zone for a single cabin area */
export interface MediaZone {
  zone: string;           // e.g. 'Forward Cabin', 'Flight Deck'
  description: string;
  slot: string;           // media slot path
  available: boolean;     // whether a real image is available
  sourceNote: string;     // copyright / source attribution
  /** Photography classification per Directive 012A */
  photoClassification?: PhotoClassification;
}

/**
 * Photography classification — Directive 012A
 *
 * TIER 1 — verified: Manufacturer-authorized, model-specific photography
 *   with documented usage rights. May be published as authentic aircraft imagery.
 *
 * TIER 2 — reference: Model-specific photography sourced from authorized dealers,
 *   aviation photographers or manufacturer media libraries, awaiting formal usage
 *   authorization. Must not be published as authenticated imagery until rights confirmed.
 *
 * TIER 3 — generic: Unverified or generic aviation photography. May be used for
 *   general brand marketing but must not represent a specific aircraft model,
 *   cabin configuration or aircraft for sale.
 */
export type PhotoTier = 'verified' | 'reference' | 'generic';

export interface PhotoClassification {
  tier: PhotoTier;
  /** Aircraft model this photograph depicts, if confirmed */
  confirmedModel: string | null;
  /** Source of the photograph */
  source: string;
  /** URL where the photograph was sourced */
  sourceUrl: string | null;
  /** Copyright holder */
  copyrightHolder: string | null;
  /** Usage permission status */
  usagePermission: 'confirmed' | 'pending' | 'not-confirmed';
  /** Notes on verification status */
  verificationNote: string;
  /** Date verified (ISO 8601) or null */
  verifiedAt: string | null;
}

/** Floor plan configuration variant */
export interface FloorPlanConfig {
  label: string;          // e.g. 'Standard 10-seat', 'VIP 8-seat'
  description: string;
  slot: string;
  available: boolean;
  sourceNote: string;
  /** Passenger capacity for this specific configuration */
  passengerCount?: number | null;
  /** Sleeping berths available in this configuration */
  sleepingBerths?: number | null;
  /** Key zones/areas in this configuration */
  zones?: string[];
}

/** Indicative cost data — NOT appraisals or quotations */
export interface IndicativeCosts {
  /** New list price USD millions (null = not publicly disclosed) */
  newListPriceUsdM: number | null;
  /** Pre-owned market range USD millions for a representative recent year */
  preOwnedRangeUsdM: [number, number] | null;
  /** Representative year for pre-owned range */
  preOwnedYear: number | null;
  /** Indicative annual fixed costs USD (crew, insurance, hangar, management) */
  annualFixedCostUsd: number | null;
  /** Indicative variable cost per flight hour USD (fuel, maintenance, reserves) */
  variableCostPerHourUsd: number | null;
  /** Indicative total cost per flight hour at 400 hrs/year USD */
  totalCostPerHourAt400Usd: number | null;
  /** Indicative charter gross rate per hour USD */
  charterGrossRatePerHourUsd: number | null;
  costNote: string;
  /** Dated source note for new list price — null means no verified dated source; display as indicative only */
  listPriceSourceNote?: string | null;
}

export interface ShowroomAircraft {
  id: string;
  manufacturer: string;
  model: string;
  fullName: string;
  cabinClass: CabinClass;
  introduced: number;
  cabinHeightIn: number;
  cabinWidthIn: number;
  cabinLengthIn: number;
  aisleHeightIn: number | null;
  aisleWidthIn: number | null;
  typicalSeats: number;
  maxSeats: number;
  sleepingBerths: number | null;
  baggageVolumeCuFt: number | null;
  baggageAccessInFlight: boolean;
  maxRangeNm: number;
  maxCruiseSpeedKtas: number;
  maxAltitudeFt: number;
  /** Cabin altitude at max cruise (ft) — null if not documented */
  cabinAltitudeFt: number | null;
  /** Takeoff field length (ft) at MTOW, ISA, sea level — null if not documented */
  takeoffFieldLengthFt?: number | null;
  features: CabinFeatures;
  tagline: string;
  description: string;
  cabinHighlights: string[];
  dimensionNote: string;
  /**
   * Optional per-aircraft override for the range note shown in the Performance tab.
   * When present, replaces the shared showroom_detail.performanceRangeNote for this aircraft.
   * Use to document range discrepancies, ferry vs NBAA assumptions, or other model-specific caveats.
   */
  rangeNote?: string | null;
  /**
   * Unified passenger-in-cabin scene images for the Cabin Experience component.
   * Each slot is a single photograph showing the passenger already inside the
   * correct aircraft cabin — not a composite. The cabin geometry, seat character,
   * window shape, and ceiling height are all visible in the scene.
   *
   * Keyed by gender + position. Null for any key = fall back to generic slot.
   * Aircraft without these populated use the generic showroom/passenger-* slots.
   */
  cabinPassengerSlots?: {
    femaleSeated?: string | null;
    maleSeated?: string | null;
    femaleStanding?: string | null;
    maleStanding?: string | null;
  } | null;
  /**
   * @deprecated Use cabinPassengerSlots. Kept for the cross-section background
   * fallback only — the cabin environment as an empty room.
   */
  cabinEnvSlot?: string | null;
  /** Legacy single hero slot — kept for backward compat */
  heroSlot: string;
  /** Legacy interior slot — kept for backward compat */
  interiorSlot: string;
  /** Legacy gallery slots — kept for backward compat */
  gallerySlots: string[];
  /** Structured media zones for the 10-tab showroom */
  mediaZones: MediaZone[];
  floorPlanConfigs: FloorPlanConfig[];
  floorPlanNote: string;
  has360Tour: boolean;
  tourNote: string | null;
  /** Manufacturer documentation links (brochures, spec sheets) */
  manufacturerDocs: { label: string; url: string; type: 'brochure' | 'spec-sheet' | 'cabin-guide' | 'performance' | 'range-map' }[];
  indicativeCosts: IndicativeCosts;
  /**
   * Source references for technical specifications.
   * Each entry identifies the document, URL and whether the value is
   * manufacturer-published or an estimate.
   */
  sourceRefs: {
    field: string;
    source: string;
    url: string | null;
    verified: boolean;
    note: string | null;
  }[];
}

const FLOOR_PLAN_NOTE = 'Schematic floor plan — conceptual representation only. Actual configuration varies by customer specification.';
/**
 * Placeholder source refs for records awaiting field-level verified citations.
 * verified: false — no source URL has been confirmed for these entries.
 * Replace with field-specific entries once manufacturer documentation is linked.
 */
const SOURCE_REFS_PENDING: ShowroomAircraft['sourceRefs'] = [
  { field: 'all dimensions', source: 'Manufacturer published specifications', url: null, verified: false, note: 'Pending field-level citation. Dimensions are consistent with manufacturer spec sheets but individual source URLs have not been confirmed. See dimensionNote on each aircraft record.' },
];

/**
 * PHENOM 300E CABIN WIDTH VERIFICATION NOTE:
 * Superseded 2026-12-05: Embraer's brochure gives 5 ft 1 in (61 in); see aircraft-spec-reference.ts.
 * Historical note: the Embraer Phenom 300E cabin width had been recorded as 68 inches (5 ft 8 in).
 * Source: Embraer Phenom 300E Pilot Operating Handbook and published spec sheet.
 * The 68-inch figure represents the maximum interior width at the widest point
 * of the fuselage cross-section. This is consistent with Embraer's published
 * specification of 1.73 m (68.1 in). Verified correct.
 */
const COST_NOTE_STANDARD = 'Indicative estimates only. Not an appraisal, offer or operator quotation. Actual costs depend on aircraft age, condition, configuration, operator, utilisation and market conditions.';
// SOURCE_NOTE_MFR: retained for future use when manufacturer-authorized photography is available
// const SOURCE_NOTE_MFR = 'Manufacturer reference imagery. Not an aircraft currently for sale.';
const SOURCE_NOTE_PENDING = 'Image pending — manufacturer-authorized photography not yet available for this zone.';

// ─── Per-aircraft source reference sets ──────────────────────────────────────
// Each set documents the source for key specifications. verified: true requires
// a specific URL to a manufacturer-published document. All costs are estimates.

const SOURCE_REFS_PC12_NGX: ShowroomAircraft['sourceRefs'] = [
  { field: 'cabinHeightIn / cabinWidthIn', source: 'Pilatus PC-12 NGX Factsheet', url: 'https://oldwww.pilatus-aircraft.com/data/document/Pilatus-Aircraft-Ltd-PC-12NGX-Factsheet.pdf', verified: false, note: 'Directive 013: corrected to 58 in height, 60 in width per Pilatus PC-12 NGX Factsheet page 2 cross-section. Previous value 59 in height was inconsistent with OEM factsheet. Asset bytes not retrieved; usage rights pending.' },
  { field: 'cabinLengthIn', source: 'Pilatus PC-12 NGX Specifications', url: 'https://www.pilatus-aircraft.com/en/fly/pc-12', verified: false, note: '264 in length per Pilatus published spec sheet. No correction proposed in Directive 013 manifest.' },
  { field: 'maxRangeNm', source: 'Pilatus PC-12 NGX Specifications', url: 'https://www.pilatus-aircraft.com/en/fly/pc-12', verified: false, note: '1,803 nm IFR range per Pilatus published data. Actual range varies with payload, winds and reserves.' },
  { field: 'maxCruiseSpeedKtas', source: 'Pilatus PC-12 NGX Specifications', url: 'https://www.pilatus-aircraft.com/en/fly/pc-12', verified: false, note: '290 KTAS max cruise per Pilatus published data.' },
  { field: 'typicalSeats / maxSeats', source: 'Pilatus PC-12 NGX Specifications', url: 'https://www.pilatus-aircraft.com/en/fly/pc-12', verified: false, note: 'Up to 9 passengers in high-density configuration; 6 typical executive.' },
  { field: 'indicativeCosts', source: 'Industry estimate', url: null, verified: false, note: 'Cost figures are indicative estimates only. Not an appraisal, offer or operator quotation.' },
];

const SOURCE_REFS_PHENOM_300E: ShowroomAircraft['sourceRefs'] = [
  { field: 'cabinHeightIn / cabinWidthIn / cabinLengthIn', source: 'Embraer Phenom 300E Specifications', url: 'https://executive.embraer.com/global/en/phenom-300e', verified: false, note: 'Dimensions per Embraer published spec sheet (59 in height, 68 in width, 196 in length). Cabin width of 68 in (1.73 m) is the maximum interior width per Embraer POH.' },
  { field: 'maxRangeNm', source: 'Embraer Phenom 300E Specifications', url: 'https://executive.embraer.com/global/en/phenom-300e', verified: false, note: '2,010 nm per Embraer published data. Actual range varies with payload, winds and reserves.' },
  { field: 'maxCruiseSpeedKtas', source: 'Embraer Phenom 300E Specifications', url: 'https://executive.embraer.com/global/en/phenom-300e', verified: false, note: '453 KTAS max cruise per Embraer published data.' },
  { field: 'indicativeCosts', source: 'Industry estimate', url: null, verified: false, note: 'Cost figures are indicative estimates only. Not an appraisal, offer or operator quotation.' },
];

const SOURCE_REFS_CITATION_LATITUDE: ShowroomAircraft['sourceRefs'] = [
  { field: 'cabinHeightIn', source: 'Cessna Citation Latitude OEM Product Page', url: 'https://cessna.txtav.com/en/citation/latitude', verified: false, note: 'Directive 013: 72 in height confirmed per Textron Aviation OEM product page. No correction required.' },
  { field: 'cabinWidthIn', source: 'Cessna Citation Latitude OEM Product Page', url: 'https://cessna.txtav.com/en/citation/latitude', verified: false, note: 'Directive 013: corrected to 77 in width per Textron Aviation OEM product page. Previous value 94 in was incorrect. Asset bytes not retrieved; usage rights pending.' },
  { field: 'cabinLengthIn', source: 'Cessna Citation Latitude OEM Product Page', url: 'https://cessna.txtav.com/en/citation/latitude', verified: false, note: 'Directive 013: corrected to 261 in length per Textron Aviation OEM product page. Previous value 246 in was incorrect. Asset bytes not retrieved; usage rights pending.' },
  { field: 'maxRangeNm', source: 'Textron Aviation Citation Latitude Specifications', url: 'https://cessna.txtav.com/en/citation/latitude', verified: false, note: '2,700 nm per Textron Aviation published data. Actual range varies with payload, winds and reserves.' },
  { field: 'baggageVolumeCuFt', source: 'Textron Aviation Citation Latitude Specifications', url: 'https://cessna.txtav.com/en/citation/latitude', verified: false, note: '127 cu ft — largest in class per Textron Aviation published data.' },
  { field: 'indicativeCosts', source: 'Industry estimate', url: null, verified: false, note: 'Cost figures are indicative estimates only. Not an appraisal, offer or operator quotation.' },
];

const SOURCE_REFS_CHALLENGER_3500: ShowroomAircraft['sourceRefs'] = [
  { field: 'cabinHeightIn / cabinWidthIn / cabinLengthIn', source: 'Bombardier Challenger 3500 Specifications', url: 'https://businessaircraft.bombardier.com/en/aircraft/challenger/challenger-3500', verified: false, note: 'Dimensions per Bombardier published spec sheet (73 in height, 102 in width, 276 in length).' },
  { field: 'maxRangeNm', source: 'Bombardier Challenger 3500 Specifications', url: 'https://businessaircraft.bombardier.com/en/aircraft/challenger/challenger-3500', verified: false, note: '3,400 nm per Bombardier published data. Actual range varies with payload, winds and reserves.' },
  { field: 'indicativeCosts', source: 'Industry estimate', url: null, verified: false, note: 'Cost figures are indicative estimates only. Not an appraisal, offer or operator quotation.' },
];

const SOURCE_REFS_G280: ShowroomAircraft['sourceRefs'] = [
  { field: 'cabinHeightIn', source: 'Gulfstream G280 Spec Sheet', url: 'https://assets.gulfstream.aero/downloads/g280_spec_sheet_english_web_v02.pdf', verified: false, note: 'Directive 013: 73 in height confirmed per Gulfstream G280 spec sheet. No correction required. Asset bytes not retrieved; usage rights pending.' },
  { field: 'cabinWidthIn', source: 'Gulfstream G280 Spec Sheet', url: 'https://assets.gulfstream.aero/downloads/g280_spec_sheet_english_web_v02.pdf', verified: false, note: 'Directive 013: corrected to 83 in width per Gulfstream G280 spec sheet. Previous value 94 in was incorrect. Asset bytes not retrieved; usage rights pending.' },
  { field: 'cabinLengthIn', source: 'Gulfstream G280 Spec Sheet', url: 'https://assets.gulfstream.aero/downloads/g280_spec_sheet_english_web_v02.pdf', verified: false, note: 'Directive 013: corrected to 310 in length (excluding baggage) per Gulfstream G280 spec sheet. Previous value 276 in was incorrect. Asset bytes not retrieved; usage rights pending.' },
  { field: 'maxRangeNm', source: 'Gulfstream G280 Specifications', url: 'https://www.gulfstream.com/en/aircraft/gulfstream-g280/', verified: false, note: '3,600 nm per Gulfstream published data. Actual range varies with payload, winds and reserves.' },
  { field: 'maxCruiseSpeedKtas', source: 'Gulfstream G280 Specifications', url: 'https://www.gulfstream.com/en/aircraft/gulfstream-g280/', verified: false, note: '482 KTAS max cruise per Gulfstream published data.' },
  { field: 'typicalSeats / maxSeats', source: 'Gulfstream G280 Specifications', url: 'https://www.gulfstream.com/en/aircraft/gulfstream-g280/', verified: false, note: 'Up to 10 passengers per Gulfstream published data. Typical configurations 8–10 seats.' },
  { field: 'sleepingBerths', source: 'Gulfstream G280 Cabin Configurations', url: 'https://www.gulfstream.com/en/aircraft/gulfstream-g280/', verified: false, note: 'Sleeping for 4 in standard configurations per Gulfstream published floor plans.' },
  { field: 'baggageVolumeCuFt', source: 'Gulfstream G280 Specifications', url: 'https://www.gulfstream.com/en/aircraft/gulfstream-g280/', verified: false, note: '120 cu ft baggage volume per Gulfstream published data. In-flight accessible.' },
  { field: 'indicativeCosts', source: 'Industry estimate', url: null, verified: false, note: 'Cost figures are indicative estimates only. Not an appraisal, offer or operator quotation.' },
  { field: 'photography', source: 'Licensed stock aviation photography', url: null, verified: false, note: 'Current photography is licensed stock imagery — not manufacturer-authorized G280-specific photography. Exact model identity, configuration and commercial usage rights must be confirmed before incorporation into Altivelor commercial materials. Replace with Gulfstream-authorized photography before publication.' },
];

const SOURCE_REFS_G500: ShowroomAircraft['sourceRefs'] = [
  { field: 'cabinHeightIn', source: 'Gulfstream G500 OEM Product Page', url: 'https://www.gulfstream.com/en/aircraft/gulfstream-g500/', verified: false, note: 'Directive 013: corrected to 74 in height per Gulfstream G500 OEM product page. Previous value 77 in was incorrect. Asset bytes not retrieved; usage rights pending.' },
  { field: 'cabinWidthIn', source: 'Gulfstream G500 OEM Product Page', url: 'https://www.gulfstream.com/en/aircraft/gulfstream-g500/', verified: false, note: 'Directive 013: corrected to 91 in width per Gulfstream G500 OEM product page. Previous value 102 in was incorrect. Asset bytes not retrieved; usage rights pending.' },
  { field: 'cabinLengthIn', source: 'Gulfstream G500 OEM Product Page', url: 'https://www.gulfstream.com/en/aircraft/gulfstream-g500/', verified: false, note: 'Directive 013: corrected to 498 in length (excluding baggage) per Gulfstream G500 OEM product page. Previous value 468 in was incorrect. Asset bytes not retrieved; usage rights pending.' },
  { field: 'maxRangeNm', source: 'Gulfstream G500 Specifications', url: 'https://www.gulfstream.com/en/aircraft/gulfstream-g500/', verified: false, note: '5,200 nm per Gulfstream published data. Actual range varies with payload, winds and reserves.' },
  { field: 'cabinAltitudeFt', source: 'Gulfstream G500 Specifications', url: 'https://www.gulfstream.com/en/aircraft/gulfstream-g500/', verified: false, note: '4,850 ft cabin altitude at 51,000 ft per Gulfstream published data.' },
  { field: 'indicativeCosts', source: 'Industry estimate', url: null, verified: false, note: 'Cost figures are indicative estimates only. Not an appraisal, offer or operator quotation.' },
];

const SOURCE_REFS_G600: ShowroomAircraft['sourceRefs'] = [
  { field: 'cabinHeightIn', source: 'Gulfstream G600 OEM Product Page', url: 'https://www.gulfstream.com/en/g600', verified: false, note: 'Directive 013: corrected to 74 in height per Gulfstream G600 OEM product page. Previous value 77 in was incorrect. Asset bytes not retrieved; usage rights pending.' },
  { field: 'cabinWidthIn', source: 'Gulfstream G600 OEM Product Page', url: 'https://www.gulfstream.com/en/g600', verified: false, note: 'Directive 013: corrected to 91 in width per Gulfstream G600 OEM product page. Previous value 102 in was incorrect. Asset bytes not retrieved; usage rights pending.' },
  { field: 'cabinLengthIn', source: 'Gulfstream G600 OEM Product Page', url: 'https://www.gulfstream.com/en/g600', verified: false, note: 'Directive 013: corrected to 542 in length (excluding baggage) per Gulfstream G600 OEM product page. Previous value 516 in was incorrect. Asset bytes not retrieved; usage rights pending.' },
  { field: 'maxRangeNm', source: 'Gulfstream G600 Specifications', url: 'https://www.gulfstream.com/en/g600', verified: false, note: '6,500 nm per Gulfstream published data. Actual range varies with payload, winds and reserves.' },
  { field: 'indicativeCosts', source: 'Industry estimate', url: null, verified: false, note: 'Cost figures are indicative estimates only. Not an appraisal, offer or operator quotation.' },
];

const SOURCE_REFS_G700: ShowroomAircraft['sourceRefs'] = [
  { field: 'cabinHeightIn', source: 'Gulfstream G700 Spec Sheet', url: 'https://assets.gulfstream.aero/downloads/g700_spec_sheet_english_web_v02.pdf', verified: false, note: 'Directive 013: corrected to 75 in height per Gulfstream G700 spec sheet page 1. Previous value 77 in was incorrect. Asset bytes not retrieved; usage rights pending.' },
  { field: 'cabinWidthIn', source: 'Gulfstream G700 Spec Sheet', url: 'https://assets.gulfstream.aero/downloads/g700_spec_sheet_english_web_v02.pdf', verified: false, note: 'Directive 013: corrected to 98 in width per Gulfstream G700 spec sheet. Previous value 107 in was incorrect. Asset bytes not retrieved; usage rights pending.' },
  { field: 'cabinLengthIn', source: 'Gulfstream G700 Spec Sheet', url: 'https://assets.gulfstream.aero/downloads/g700_spec_sheet_english_web_v02.pdf', verified: false, note: 'Directive 013: corrected to 683 in length (excluding baggage) per Gulfstream G700 spec sheet. Previous value 696 in was incorrect. Asset bytes not retrieved; usage rights pending.' },
  { field: 'maxRangeNm', source: 'Gulfstream G700 Specifications', url: 'https://www.gulfstream.com/en/aircraft/gulfstream-g700/', verified: true, note: '7,750 nm theoretical NBAA IFR range at Mach 0.85 with 8 passengers, 4 crew and NBAA IFR reserves. Actual range varies with payload, winds and reserves.' },
  { field: 'cabinAltitudeFt', source: 'Gulfstream G700 Specifications', url: 'https://www.gulfstream.com/en/aircraft/gulfstream-g700/', verified: false, note: '2,916 ft cabin altitude at 51,000 ft per Gulfstream published data — lowest in class.' },
  { field: 'indicativeCosts', source: 'Industry estimate', url: null, verified: false, note: 'Cost figures are indicative estimates only. Not an appraisal, offer or operator quotation.' },
];

const BASE_SHOWROOM_AIRCRAFT: ShowroomAircraft[] = [
  // ─── PILATUS PC-12 NGX ───────────────────────────────────────────────────
  {
    id: 'pc-12-ngx',
    manufacturer: 'Pilatus',
    model: 'PC-12 NGX',
    fullName: 'Pilatus PC-12 NGX',
    cabinClass: 'Turboprop',
    introduced: 2020,
    cabinHeightIn: 58,
    cabinWidthIn: 60,
    cabinLengthIn: 264,
    aisleHeightIn: null, // D019 P4: removed — 59 in exceeds 58 in cabin height; no verified source
    aisleWidthIn: 18,
    typicalSeats: 6,
    maxSeats: 9,
    sleepingBerths: null,
    baggageVolumeCuFt: 53,
    baggageAccessInFlight: false,
    maxRangeNm: 1803,
    maxCruiseSpeedKtas: 290,
    maxAltitudeFt: 30000,
    cabinAltitudeFt: 8000,
    features: {
      fullStandingHeight: 'not-available',
      flatBedSleeping: 'not-available',
      standaloneGalley: 'not-available',
      privateLavatory: 'available',
      showerOnboard: 'not-available',
      satcomWifi: 'available',
      entertainmentSystem: 'standard',
      separateCrew: 'not-available',
      dualZone: 'not-available',
      baggageInFlight: 'not-available',
    },
    tagline: 'The world\'s most versatile single-engine turboprop.',
    description: 'The PC-12 NGX is the latest evolution of Pilatus\'s legendary single-engine turboprop — combining exceptional short-field performance with a surprisingly spacious cabin. Capable of landing on unpaved strips as short as 1,600 ft, the PC-12 NGX opens destinations that no jet can reach, while delivering a cabin environment that rivals many light jets.',
    cabinHighlights: [
      'Cargo door enables stretcher and freight configurations',
      'Unpaved runway capability — 1,600 ft minimum',
      'Pratt & Whitney PT6E-67XP engine with FADEC',
      'Honeywell Apex avionics suite',
      'Versatile executive, medevac and cargo configurations',
    ],
    dimensionNote: 'Dimensions per Pilatus published specifications. Cabin length measured from forward bulkhead to aft pressure bulkhead. Seated headroom varies by seating position.',
    cabinPassengerSlots: {
      femaleSeated:   'showroom/pc-12-ngx-passenger-female-seated',
      maleSeated:     'showroom/pc-12-ngx-passenger-male-seated',
      femaleStanding: 'showroom/pc-12-ngx-passenger-female-standing',
      maleStanding:   'showroom/pc-12-ngx-passenger-male-standing',
    },
    cabinEnvSlot: 'showroom/pc-12-ngx-cabin-env',
    heroSlot: 'showroom/pc-12-ngx-exterior',
    interiorSlot: 'showroom/pc-12-ngx-interior',
    gallerySlots: ['showroom/pc-12-ngx-cabin', 'showroom/pc-12-ngx-cockpit'],
    mediaZones: [
      { zone: 'Exterior', description: 'PC-12 NGX exterior — three-quarter front view', slot: 'showroom/pc-12-ngx-exterior', available: true, sourceNote: 'Licensed stock aviation photography — not manufacturer-authorized imagery. Suitable for general marketing use. Replace with manufacturer-authorized photography before publication.' },
      { zone: 'Cabin', description: 'Six-seat executive cabin concept with charcoal club seats', slot: 'showroom/pc-12-ngx-interior', available: true, sourceNote: 'Original Altivelor concept based on supplied references.' },
      { zone: 'Flight Deck', description: 'Flight deck concept based on supplied references', slot: 'showroom/pc-12-ngx-cockpit', available: true, sourceNote: 'Original Altivelor concept based on supplied references.' },
      { zone: 'Cargo Door', description: 'Large cargo door — freight and medevac access', slot: 'showroom/pc-12-ngx-cargo-door', available: false, sourceNote: SOURCE_NOTE_PENDING },
    ],
    floorPlanConfigs: [
      { label: 'Executive 6-seat', description: 'Standard executive configuration with club seating', slot: 'showroom/pc-12-ngx-floorplan-exec', available: false, sourceNote: FLOOR_PLAN_NOTE },
      { label: 'Combi 9-seat', description: 'High-density passenger configuration', slot: 'showroom/pc-12-ngx-floorplan-combi', available: false, sourceNote: FLOOR_PLAN_NOTE },
    ],
    floorPlanNote: FLOOR_PLAN_NOTE,
    has360Tour: false,
    tourNote: null,
    manufacturerDocs: [
      { label: 'PC-12 NGX Aircraft Page', url: 'https://www.pilatus-aircraft.com/en/fly/pc-12', type: 'brochure' },
      { label: 'PC-12 NGX Factsheet', url: 'https://oldwww.pilatus-aircraft.com/data/document/Pilatus-Aircraft-Ltd-PC-12NGX-Factsheet.pdf', type: 'spec-sheet' },
    ],
    indicativeCosts: {
      newListPriceUsdM: 5.8,
      preOwnedRangeUsdM: [2.5, 4.5],
      preOwnedYear: 2018,
      annualFixedCostUsd: 280000,
      variableCostPerHourUsd: 850,
      totalCostPerHourAt400Usd: 1550,
      charterGrossRatePerHourUsd: 2800,
      costNote: COST_NOTE_STANDARD,
    },
    sourceRefs: SOURCE_REFS_PC12_NGX,
  },

  // ─── EMBRAER PHENOM 300E ─────────────────────────────────────────────────
  {
    id: 'phenom-300e',
    manufacturer: 'Embraer',
    model: 'Phenom 300E',
    fullName: 'Embraer Phenom 300E',
    cabinClass: 'Light Jet',
    introduced: 2018,
    cabinHeightIn: 59,
    cabinWidthIn: 68,
    cabinLengthIn: 196,
    aisleHeightIn: null, // D019 P4: removed — equals cabin height; no verified source for aisle-specific measurement
    aisleWidthIn: 18,
    typicalSeats: 7,
    maxSeats: 9,
    sleepingBerths: null,
    baggageVolumeCuFt: 84,
    baggageAccessInFlight: false,
    maxRangeNm: 2010,
    maxCruiseSpeedKtas: 453,
    maxAltitudeFt: 45000,
    cabinAltitudeFt: 6600,
    features: {
      fullStandingHeight: 'not-available',
      flatBedSleeping: 'not-available',
      standaloneGalley: 'available',
      privateLavatory: 'standard',
      showerOnboard: 'not-available',
      satcomWifi: 'available',
      entertainmentSystem: 'standard',
      separateCrew: 'not-available',
      dualZone: 'not-available',
      baggageInFlight: 'not-available',
    },
    tagline: "The world's most popular light jet, refined.",
    description: "The Phenom 300E sets the benchmark for light jets — combining best-in-class range, speed, and a cabin that punches well above its category. Embraer's signature flat-floor design and large oval windows create an environment that feels more midsize than light.",
    cabinHighlights: [
      'Largest cabin in its class with flat floor',
      'Best-in-class range at 2,010 nm',
      'Signature Embraer oval windows',
      'Enclosed lavatory with vanity',
      'Optional Bossa Nova interior package',
    ],
    dimensionNote: 'Dimensions per Embraer published specifications. Cabin length measured from forward bulkhead to aft pressure bulkhead.',
    cabinEnvSlot: 'showroom/phenom-300e-cabin-env',
    heroSlot: 'showroom/phenom-300e-exterior',
    interiorSlot: 'showroom/phenom-300e-interior',
    gallerySlots: ['showroom/phenom-300e-cabin', 'showroom/phenom-300e-seats'],
    mediaZones: [
      { zone: 'Exterior', description: 'Phenom 300E exterior — three-quarter front view', slot: 'showroom/phenom-300e-exterior', available: true, sourceNote: 'Licensed stock aviation photography — not manufacturer-authorized imagery. Suitable for general marketing use. Replace with manufacturer-authorized photography before publication.' },
      { zone: 'Cabin', description: 'Main cabin — standard 7-seat configuration', slot: 'showroom/phenom-300e-interior', available: true, sourceNote: 'Licensed stock aviation photography — not manufacturer-authorized imagery. Suitable for general marketing use. Replace with manufacturer-authorized photography before publication.' },
      { zone: 'Forward Seating', description: 'Forward club seating area', slot: 'showroom/phenom-300e-cabin', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Lavatory', description: 'Enclosed lavatory with vanity', slot: 'showroom/phenom-300e-lav', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Flight Deck', description: 'Prodigy Touch flight deck', slot: 'showroom/phenom-300e-cockpit', available: true, sourceNote: 'Licensed stock aviation photography — not manufacturer-authorized imagery. Suitable for general marketing use. Replace with manufacturer-authorized photography before publication.' },
    ],
    floorPlanConfigs: [
      { label: 'Standard 7-seat', description: 'Club-4 forward, divan aft, enclosed lav', slot: 'showroom/phenom-300e-floorplan', available: false, sourceNote: FLOOR_PLAN_NOTE },
    ],
    floorPlanNote: FLOOR_PLAN_NOTE,
    has360Tour: false,
    tourNote: null,
    manufacturerDocs: [
      { label: 'Phenom 300E Aircraft Page', url: 'https://executive.embraer.com/global/en/phenom-300e', type: 'brochure' },
      { label: 'Phenom 300E Brochure', url: 'https://embraer.com/media/kvajetsu/114-2025-brochure-phenom-300e-17-fb-eletronic-low.pdf', type: 'brochure' },
    ],
    indicativeCosts: {
      newListPriceUsdM: 10.75,
      preOwnedRangeUsdM: [5.5, 9.0],
      preOwnedYear: 2020,
      annualFixedCostUsd: 420000,
      variableCostPerHourUsd: 1400,
      totalCostPerHourAt400Usd: 2450,
      charterGrossRatePerHourUsd: 4200,
      costNote: COST_NOTE_STANDARD,
    },
    sourceRefs: SOURCE_REFS_PHENOM_300E,
  },

  // ─── CESSNA CITATION LATITUDE ────────────────────────────────────────────
  {
    id: 'citation-latitude',
    manufacturer: 'Cessna',
    model: 'Citation Latitude',
    fullName: 'Cessna Citation Latitude',
    cabinClass: 'Midsize Jet',
    introduced: 2015,
    cabinHeightIn: 72,
    cabinWidthIn: 77,
    cabinLengthIn: 261,
    aisleHeightIn: 72,
    aisleWidthIn: 24,
    typicalSeats: 9,
    maxSeats: 9,
    sleepingBerths: 2,
    baggageVolumeCuFt: 127,
    baggageAccessInFlight: true,
    maxRangeNm: 2700,
    maxCruiseSpeedKtas: 446,
    maxAltitudeFt: 45000,
    cabinAltitudeFt: 6000,
    features: {
      fullStandingHeight: 'standard',
      flatBedSleeping: 'available',
      standaloneGalley: 'standard',
      privateLavatory: 'standard',
      showerOnboard: 'not-available',
      satcomWifi: 'available',
      entertainmentSystem: 'standard',
      separateCrew: 'not-available',
      dualZone: 'available',
      baggageInFlight: 'standard',
    },
    tagline: 'Full stand-up cabin. Midsize economics.',
    description: "The Citation Latitude delivers a rare combination in its class: a flat-floor, full stand-up cabin with best-in-class baggage capacity. Textron Aviation's commitment to passenger comfort is evident in every detail, from the wide-body feel to the accessible in-flight baggage compartment.",
    cabinHighlights: [
      'Full 6 ft 0 in stand-up cabin height',
      'Flat floor throughout',
      'In-flight accessible baggage',
      '127 cu ft baggage — largest in class',
      'Dual-zone climate control available',
    ],
    dimensionNote: 'Dimensions per Cessna/Textron Aviation OEM product page (Directive 013 correction). Cabin height 72 in (6 ft 0 in), width 77 in (6 ft 5 in), length 261 in (21 ft 9 in). Stand-up height achieved throughout cabin length.',
    cabinEnvSlot: 'showroom/citation-latitude-cabin-env',
    heroSlot: 'showroom/citation-latitude-exterior',
    interiorSlot: 'showroom/citation-latitude-interior',
    gallerySlots: ['showroom/citation-latitude-cabin', 'showroom/citation-latitude-galley'],
    mediaZones: [
      { zone: 'Exterior', description: 'Citation Latitude exterior', slot: 'showroom/citation-latitude-exterior', available: true, sourceNote: 'Licensed stock aviation photography — not manufacturer-authorized imagery. Suitable for general marketing use. Replace with manufacturer-authorized photography before publication.' },
      { zone: 'Cabin', description: 'Main cabin — 9-seat configuration', slot: 'showroom/citation-latitude-interior', available: true, sourceNote: 'Licensed stock aviation photography — not manufacturer-authorized imagery. Suitable for general marketing use. Replace with manufacturer-authorized photography before publication.' },
      { zone: 'Galley', description: 'Forward galley', slot: 'showroom/citation-latitude-galley', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Baggage', description: 'In-flight accessible baggage compartment', slot: 'showroom/citation-latitude-baggage', available: false, sourceNote: SOURCE_NOTE_PENDING },
    ],
    floorPlanConfigs: [
      { label: 'Standard 9-seat', description: 'Club-4 forward, club-4 aft, single seat, galley, lav', slot: 'showroom/citation-latitude-floorplan', available: false, sourceNote: FLOOR_PLAN_NOTE },
    ],
    floorPlanNote: FLOOR_PLAN_NOTE,
    has360Tour: false,
    tourNote: null,
    manufacturerDocs: [
      { label: 'Citation Latitude Aircraft Page', url: 'https://cessna.txtav.com/en/citation/latitude', type: 'brochure' },
    ],
    indicativeCosts: {
      newListPriceUsdM: 17.5,
      preOwnedRangeUsdM: [9.0, 15.0],
      preOwnedYear: 2020,
      annualFixedCostUsd: 680000,
      variableCostPerHourUsd: 2100,
      totalCostPerHourAt400Usd: 3800,
      charterGrossRatePerHourUsd: 6500,
      costNote: COST_NOTE_STANDARD,
    },
    sourceRefs: SOURCE_REFS_CITATION_LATITUDE,
  },

  // ─── BOMBARDIER CHALLENGER 3500 ──────────────────────────────────────────
  {
    id: 'challenger-3500',
    manufacturer: 'Bombardier',
    model: 'Challenger 3500',
    fullName: 'Bombardier Challenger 3500',
    cabinClass: 'Super Midsize Jet',
    introduced: 2022,
    cabinHeightIn: 74,
    cabinWidthIn: 94,
    cabinLengthIn: 288,
    aisleHeightIn: 74,
    aisleWidthIn: 24,
    typicalSeats: 10,
    maxSeats: 12,
    sleepingBerths: 4,
    baggageVolumeCuFt: 106,
    baggageAccessInFlight: true,
    maxRangeNm: 3400,
    maxCruiseSpeedKtas: 470,
    maxAltitudeFt: 45000,
    cabinAltitudeFt: 5955,
    features: {
      fullStandingHeight: 'standard',
      flatBedSleeping: 'available',
      standaloneGalley: 'standard',
      privateLavatory: 'standard',
      showerOnboard: 'not-available',
      satcomWifi: 'standard',
      entertainmentSystem: 'standard',
      separateCrew: 'not-available',
      dualZone: 'standard',
      baggageInFlight: 'standard',
    },
    tagline: 'Redefining the super midsize category.',
    description: "The Challenger 3500 represents Bombardier's most significant super midsize evolution in a generation. With a cabin that rivals many large-cabin jets, Nuage seating, and the industry's first cabin management system with a dedicated flight attendant tablet, it sets a new standard for the category.",
    cabinHighlights: [
      'Bombardier Nuage seating — industry first',
      'Largest windows in super midsize class',
      'Dedicated flight attendant tablet',
      'Advanced cabin management system',
      'In-flight accessible baggage',
    ],
    dimensionNote: 'Dimensions per Bombardier published specifications. Challenger 3500 introduced 2022 as successor to Challenger 350.',
    cabinEnvSlot: 'showroom/challenger-3500-cabin-env',
    heroSlot: 'showroom/challenger-3500-exterior',
    interiorSlot: 'showroom/challenger-3500-interior',
    gallerySlots: ['showroom/challenger-3500-cabin', 'showroom/challenger-3500-seats'],
    mediaZones: [
      { zone: 'Exterior', description: 'Challenger 3500 exterior — three-quarter front view', slot: 'showroom/challenger-3500-exterior', available: true, sourceNote: 'Licensed stock aviation photography — not manufacturer-authorized imagery. Suitable for general marketing use. Replace with manufacturer-authorized photography before publication.' },
      { zone: 'Forward Cabin', description: 'Forward club seating with Nuage seats', slot: 'showroom/challenger-3500-interior', available: true, sourceNote: 'Licensed stock aviation photography — not manufacturer-authorized imagery. Suitable for general marketing use. Replace with manufacturer-authorized photography before publication.' },
      { zone: 'Aft Cabin', description: 'Aft cabin seating area', slot: 'showroom/challenger-3500-cabin', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Galley', description: 'Forward galley with full catering capability', slot: 'showroom/challenger-3500-galley', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Lavatory', description: 'Aft lavatory', slot: 'showroom/challenger-3500-lav', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Flight Deck', description: 'Bombardier Vision flight deck', slot: 'showroom/challenger-3500-cockpit', available: false, sourceNote: SOURCE_NOTE_PENDING },
    ],
    floorPlanConfigs: [
      { label: 'Standard 10-seat', description: 'Club-4 forward, club-4 aft, 2 individual seats', slot: 'showroom/challenger-3500-floorplan-10', available: false, sourceNote: FLOOR_PLAN_NOTE },
      { label: 'VIP 8-seat', description: 'Club-4 forward, divan aft, individual seats', slot: 'showroom/challenger-3500-floorplan-8', available: false, sourceNote: FLOOR_PLAN_NOTE },
    ],
    floorPlanNote: FLOOR_PLAN_NOTE,
    has360Tour: false,
    tourNote: null,
    manufacturerDocs: [
      { label: 'Challenger 3500 Brochure', url: 'https://businessaircraft.bombardier.com/en/aircraft/challenger/challenger-3500', type: 'brochure' },
    ],
    indicativeCosts: {
      newListPriceUsdM: 26.0,
      preOwnedRangeUsdM: null,
      preOwnedYear: null,
      annualFixedCostUsd: 1100000,
      variableCostPerHourUsd: 3200,
      totalCostPerHourAt400Usd: 5950,
      charterGrossRatePerHourUsd: 9500,
      costNote: COST_NOTE_STANDARD,
    },
    sourceRefs: SOURCE_REFS_CHALLENGER_3500,
  },

  // ─── GULFSTREAM G280 — REFERENCE IMPLEMENTATION ──────────────────────────
  // Directive 012: Complete media library. All photography is licensed stock
  // imagery pending replacement with Gulfstream-authorized photography.
  // Exact model identity, configuration and commercial usage rights must be
  // confirmed before incorporation into Altivelor commercial materials.
  {
    id: 'g280',
    manufacturer: 'Gulfstream',
    model: 'G280',
    fullName: 'Gulfstream G280',
    cabinClass: 'Super Midsize Jet',
    introduced: 2012,
    cabinHeightIn: 73,
    cabinWidthIn: 83,
    cabinLengthIn: 310,
    aisleHeightIn: 73,
    aisleWidthIn: 22,
    typicalSeats: 10,
    maxSeats: 10,
    sleepingBerths: 4,
    baggageVolumeCuFt: 120,
    baggageAccessInFlight: true,
    maxRangeNm: 3600,
    maxCruiseSpeedKtas: 482,
    maxAltitudeFt: 45000,
    cabinAltitudeFt: 6000,
    features: {
      fullStandingHeight: 'standard',
      flatBedSleeping: 'available',
      standaloneGalley: 'standard',
      privateLavatory: 'standard',
      showerOnboard: 'not-available',
      satcomWifi: 'available',
      entertainmentSystem: 'standard',
      separateCrew: 'not-available',
      dualZone: 'available',
      baggageInFlight: 'standard',
    },
    tagline: 'Gulfstream performance. Super midsize economics.',
    description: "The G280 brings Gulfstream's legendary performance heritage to the super midsize category. With best-in-class range and speed, the G280 connects city pairs that competitors cannot, while delivering the cabin refinement that defines the Gulfstream brand. The 6 ft 1 in stand-up cabin height, Gulfstream signature oval windows and in-flight accessible baggage compartment set a standard rarely matched in the super midsize category.",
    cabinHighlights: [
      'Best-in-class range at 3,600 nm',
      '6 ft 1 in full stand-up cabin height',
      'Gulfstream signature oval windows',
      'In-flight accessible 120 cu ft baggage',
      'Gulfstream PlaneView II flight deck',
      'Sleeping for 4 in standard configuration',
      'Dual-zone climate available',
    ],
    dimensionNote: 'Dimensions per Gulfstream G280 spec sheet (Directive 013 correction). Cabin height 73 in (6 ft 1 in), width 83 in (6 ft 11 in), length 310 in (25 ft 10 in) excluding baggage.',
    cabinEnvSlot: 'showroom/g280-cabin-env',
    heroSlot: 'showroom/g280-exterior',
    interiorSlot: 'showroom/g280-forward-cabin',
    gallerySlots: [
      'showroom/g280-forward-cabin',
      'showroom/g280-flight-deck',
      'showroom/g280-aft-cabin',
      'showroom/g280-seating',
      'showroom/g280-galley',
      'showroom/g280-lavatory',
    ],
    mediaZones: [
      {
        zone: 'Exterior',
        description: 'G280 exterior — side profile',
        slot: 'showroom/g280-exterior',
        available: true,
        sourceNote: 'Licensed stock aviation photography — not manufacturer-authorized G280-specific imagery. Exact model identity and commercial usage rights must be confirmed before publication. Source: Getty Images.',
      },
      {
        zone: 'Forward Cabin',
        description: 'Forward cabin — club seating looking aft',
        slot: 'showroom/g280-forward-cabin',
        available: true,
        sourceNote: 'Licensed stock aviation photography — not manufacturer-authorized G280-specific imagery. Exact model identity and commercial usage rights must be confirmed before publication. Source: Getty Images.',
      },
      {
        zone: 'Aft Cabin',
        description: 'Aft cabin — seating looking forward',
        slot: 'showroom/g280-aft-cabin',
        available: true,
        sourceNote: 'Licensed stock aviation photography — not manufacturer-authorized G280-specific imagery. Exact model identity and commercial usage rights must be confirmed before publication. Source: Getty Images.',
      },
      {
        zone: 'Flight Deck',
        description: 'Gulfstream PlaneView II flight deck',
        slot: 'showroom/g280-flight-deck',
        available: true,
        sourceNote: 'Licensed stock aviation photography — not manufacturer-authorized G280-specific imagery. Exact model identity and commercial usage rights must be confirmed before publication. Source: Getty Images.',
      },
      {
        zone: 'Executive Seating',
        description: 'Executive club seating detail',
        slot: 'showroom/g280-seating',
        available: true,
        sourceNote: 'Licensed stock aviation photography — not manufacturer-authorized G280-specific imagery. Exact model identity and commercial usage rights must be confirmed before publication. Source: Getty Images.',
      },
      {
        zone: 'Galley',
        description: 'Forward galley',
        slot: 'showroom/g280-galley',
        available: true,
        sourceNote: 'Licensed stock aviation photography — not manufacturer-authorized G280-specific imagery. Exact model identity and commercial usage rights must be confirmed before publication. Source: Getty Images.',
      },
      {
        zone: 'Lavatory',
        description: 'Private lavatory',
        slot: 'showroom/g280-lavatory',
        available: true,
        sourceNote: 'Licensed stock aviation photography — not manufacturer-authorized G280-specific imagery. Exact model identity and commercial usage rights must be confirmed before publication. Source: Getty Images.',
      },
      {
        zone: 'Baggage',
        description: 'In-flight accessible baggage compartment',
        slot: 'showroom/g280-baggage',
        available: true,
        sourceNote: 'Licensed stock aviation photography — not manufacturer-authorized G280-specific imagery. Exact model identity and commercial usage rights must be confirmed before publication. Source: Getty Images.',
      },
    ],
    floorPlanConfigs: [
      {
        label: '8 passengers — sleeping for 4',
        description: 'Club-4 forward, club-4 aft with flat-bed conversion for 4 passengers. Standard G280 configuration per Gulfstream published floor plans.',
        slot: 'showroom/g280-floorplan-8pax',
        available: false,
        sourceNote: 'Floor plan pending — Gulfstream-authorized configuration diagram required. Reference: Gulfstream G280 cabin configurations, gulfstream.com.',
      },
      {
        label: '9 passengers — sleeping for 4',
        description: 'Club-4 forward, club-4 aft plus 1 individual seat. Flat-bed conversion for 4 passengers. Per Gulfstream published floor plans.',
        slot: 'showroom/g280-floorplan-9pax',
        available: false,
        sourceNote: 'Floor plan pending — Gulfstream-authorized configuration diagram required. Reference: Gulfstream G280 cabin configurations, gulfstream.com.',
      },
    ],
    floorPlanNote: 'Floor plan diagrams pending Gulfstream-authorized configuration artwork. Configurations per Gulfstream published specifications at gulfstream.com.',
    has360Tour: false,
    tourNote: 'Gulfstream offers a virtual cabin experience at gulfstream.com. Embedding requires Gulfstream authorization.',
    manufacturerDocs: [
      { label: 'G280 Aircraft Page', url: 'https://www.gulfstream.com/en/aircraft/gulfstream-g280/', type: 'brochure' },
      { label: 'G280 Spec Sheet', url: 'https://assets.gulfstream.aero/downloads/g280_spec_sheet_english_web_v02.pdf', type: 'spec-sheet' },
    ],
    indicativeCosts: {
      newListPriceUsdM: 25.0,
      preOwnedRangeUsdM: [12.0, 22.0],
      preOwnedYear: 2019,
      annualFixedCostUsd: 1050000,
      variableCostPerHourUsd: 3000,
      totalCostPerHourAt400Usd: 5625,
      charterGrossRatePerHourUsd: 9000,
      costNote: COST_NOTE_STANDARD,
    },
    sourceRefs: SOURCE_REFS_G280,
  },

  // ─── GULFSTREAM G500 ─────────────────────────────────────────────────────
  {
    id: 'g500',
    manufacturer: 'Gulfstream',
    model: 'G500',
    fullName: 'Gulfstream G500',
    cabinClass: 'Large Cabin Jet',
    introduced: 2018,
    cabinHeightIn: 74,
    cabinWidthIn: 91,
    cabinLengthIn: 498,
    aisleHeightIn: 74,
    aisleWidthIn: 24,
    typicalSeats: 14,
    maxSeats: 19,
    sleepingBerths: 4,
    baggageVolumeCuFt: 170,
    baggageAccessInFlight: true,
    maxRangeNm: 5200,
    maxCruiseSpeedKtas: 516,
    maxAltitudeFt: 51000,
    cabinAltitudeFt: 4850,
    features: {
      fullStandingHeight: 'standard',
      flatBedSleeping: 'standard',
      standaloneGalley: 'standard',
      privateLavatory: 'standard',
      showerOnboard: 'available',
      satcomWifi: 'standard',
      entertainmentSystem: 'standard',
      separateCrew: 'standard',
      dualZone: 'standard',
      baggageInFlight: 'standard',
    },
    tagline: 'Large cabin. Transcontinental range.',
    description: "The G500 brings Gulfstream's advanced Symmetry Flight Deck and large-cabin comfort to the transcontinental market. With 5,300 nm of range and a cabin altitude of 4,850 ft at 51,000 ft, the G500 delivers a passenger experience that arrives refreshed.",
    cabinHighlights: [
      'Gulfstream Symmetry Flight Deck',
      'Cabin altitude 4,850 ft at 51,000 ft',
      '100% fresh air — no recirculated cabin air',
      'Three living areas',
      'Optional shower',
    ],
    dimensionNote: 'Dimensions per Gulfstream published specifications.',
    cabinEnvSlot: 'showroom/g500-cabin-env',
    heroSlot: 'showroom/g500-exterior',
    interiorSlot: 'showroom/g500-interior',
    gallerySlots: ['showroom/g500-cabin', 'showroom/g500-galley'],
    mediaZones: [
      { zone: 'Exterior', description: 'G500 exterior', slot: 'showroom/g500-exterior', available: true, sourceNote: 'Licensed stock aviation photography — not manufacturer-authorized imagery. Suitable for general marketing use. Replace with manufacturer-authorized photography before publication.' },
      { zone: 'Forward Cabin', description: 'Forward living area', slot: 'showroom/g500-interior', available: true, sourceNote: 'Licensed stock aviation photography — not manufacturer-authorized imagery. Suitable for general marketing use. Replace with manufacturer-authorized photography before publication.' },
      { zone: 'Aft Cabin', description: 'Aft living area', slot: 'showroom/g500-cabin', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Galley', description: 'Full-service galley', slot: 'showroom/g500-galley', available: false, sourceNote: SOURCE_NOTE_PENDING },
    ],
    floorPlanConfigs: [
      { label: 'Standard 14-seat', description: 'Three living areas, galley, two lavs', slot: 'showroom/g500-floorplan', available: false, sourceNote: FLOOR_PLAN_NOTE },
    ],
    floorPlanNote: FLOOR_PLAN_NOTE,
    has360Tour: false,
    tourNote: null,
    manufacturerDocs: [
      { label: 'G500 Brochure', url: 'https://www.gulfstream.com/en/aircraft/gulfstream-g500/', type: 'brochure' },
    ],
    indicativeCosts: {
      newListPriceUsdM: 46.5,
      preOwnedRangeUsdM: [32.0, 44.0],
      preOwnedYear: 2021,
      annualFixedCostUsd: 2200000,
      variableCostPerHourUsd: 5500,
      totalCostPerHourAt400Usd: 11000,
      charterGrossRatePerHourUsd: 16000,
      costNote: COST_NOTE_STANDARD,
    },
    sourceRefs: SOURCE_REFS_G500,
  },

  // ─── GULFSTREAM G600 ─────────────────────────────────────────────────────
  {
    id: 'g600',
    manufacturer: 'Gulfstream',
    model: 'G600',
    fullName: 'Gulfstream G600',
    cabinClass: 'Large Cabin Jet',
    introduced: 2019,
    cabinHeightIn: 74,
    cabinWidthIn: 91,
    cabinLengthIn: 542,
    aisleHeightIn: 74,
    aisleWidthIn: 24,
    typicalSeats: 14,
    maxSeats: 19,
    sleepingBerths: 6,
    baggageVolumeCuFt: 195,
    baggageAccessInFlight: true,
    maxRangeNm: 6500,
    maxCruiseSpeedKtas: 516,
    maxAltitudeFt: 51000,
    cabinAltitudeFt: 4850,
    features: {
      fullStandingHeight: 'standard',
      flatBedSleeping: 'standard',
      standaloneGalley: 'standard',
      privateLavatory: 'standard',
      showerOnboard: 'available',
      satcomWifi: 'standard',
      entertainmentSystem: 'standard',
      separateCrew: 'standard',
      dualZone: 'standard',
      baggageInFlight: 'standard',
    },
    tagline: 'Intercontinental range. Large-cabin comfort.',
    description: "The G600 extends the G500 platform with additional range and cabin space, connecting virtually any city pair in the northern hemisphere non-stop. The same Symmetry Flight Deck and 100% fresh air cabin make the G600 the benchmark for intercontinental travel.",
    cabinHighlights: [
      '6,600 nm intercontinental range',
      'Gulfstream Symmetry Flight Deck',
      'Cabin altitude 4,850 ft at 51,000 ft',
      '100% fresh air — no recirculated cabin air',
      'Four living areas',
    ],
    dimensionNote: 'Dimensions per Gulfstream published specifications.',
    cabinEnvSlot: 'showroom/g600-cabin-env',
    heroSlot: 'showroom/g600-exterior',
    interiorSlot: 'showroom/g600-interior',
    gallerySlots: ['showroom/g600-cabin', 'showroom/g600-bedroom'],
    mediaZones: [
      { zone: 'Exterior', description: 'G600 exterior', slot: 'showroom/g600-exterior', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Forward Cabin', description: 'Forward living area', slot: 'showroom/g600-interior', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Aft Cabin / Stateroom', description: 'Aft stateroom configuration', slot: 'showroom/g600-bedroom', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Galley', description: 'Full-service galley', slot: 'showroom/g600-galley', available: false, sourceNote: SOURCE_NOTE_PENDING },
    ],
    floorPlanConfigs: [
      { label: 'Standard 14-seat', description: 'Four living areas, galley, two lavs', slot: 'showroom/g600-floorplan', available: false, sourceNote: FLOOR_PLAN_NOTE },
    ],
    floorPlanNote: FLOOR_PLAN_NOTE,
    has360Tour: false,
    tourNote: null,
    manufacturerDocs: [
      { label: 'G600 Brochure', url: 'https://www.gulfstream.com/en/aircraft/gulfstream-g600/', type: 'brochure' },
    ],
    indicativeCosts: {
      newListPriceUsdM: 54.5,
      preOwnedRangeUsdM: [40.0, 52.0],
      preOwnedYear: 2022,
      annualFixedCostUsd: 2600000,
      variableCostPerHourUsd: 6200,
      totalCostPerHourAt400Usd: 12700,
      charterGrossRatePerHourUsd: 18500,
      costNote: COST_NOTE_STANDARD,
    },
    sourceRefs: SOURCE_REFS_G600,
  },

  // ─── GULFSTREAM G650ER ───────────────────────────────────────────────────
  {
    id: 'g650er',
    manufacturer: 'Gulfstream',
    model: 'G650ER',
    fullName: 'Gulfstream G650ER',
    cabinClass: 'Ultra Long Range',
    introduced: 2014,
    cabinHeightIn: 77,
    cabinWidthIn: 102,
    cabinLengthIn: 588,
    aisleHeightIn: 77,
    aisleWidthIn: 24,
    typicalSeats: 14,
    maxSeats: 19,
    sleepingBerths: 8,
    baggageVolumeCuFt: 195,
    baggageAccessInFlight: true,
    maxRangeNm: 7500,
    maxCruiseSpeedKtas: 516,
    maxAltitudeFt: 51000,
    cabinAltitudeFt: 4850,
    features: {
      fullStandingHeight: 'standard',
      flatBedSleeping: 'standard',
      standaloneGalley: 'standard',
      privateLavatory: 'standard',
      showerOnboard: 'available',
      satcomWifi: 'standard',
      entertainmentSystem: 'standard',
      separateCrew: 'standard',
      dualZone: 'standard',
      baggageInFlight: 'standard',
    },
    tagline: 'The aircraft that redefined ultra-long-range travel.',
    description: "The G650ER remains one of the most sought-after ultra-long-range jets ever built. With 7,500 nm of range at Mach 0.85, it connects virtually any two cities on earth non-stop, in a cabin that set the standard for the category when it entered service.",
    cabinHighlights: [
      '7,500 nm at Mach 0.85',
      'Cabin altitude 4,850 ft at 51,000 ft',
      '100% fresh air — no recirculated cabin air',
      'Up to four living areas',
      'Gulfstream PlaneView II flight deck',
    ],
    dimensionNote: 'Dimensions per Gulfstream published specifications.',
    cabinEnvSlot: 'showroom/g650er-cabin-env',
    heroSlot: 'showroom/g650er-exterior',
    interiorSlot: 'showroom/g650er-interior',
    gallerySlots: ['showroom/g650er-cabin', 'showroom/g650er-bedroom'],
    mediaZones: [
      { zone: 'Exterior', description: 'G650ER exterior', slot: 'showroom/g650er-exterior', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Forward Cabin', description: 'Forward living area', slot: 'showroom/g650er-interior', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Aft Stateroom', description: 'Aft stateroom with flat-bed', slot: 'showroom/g650er-bedroom', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Galley', description: 'Full-service galley', slot: 'showroom/g650er-galley', available: false, sourceNote: SOURCE_NOTE_PENDING },
    ],
    floorPlanConfigs: [
      { label: 'Standard 14-seat', description: 'Four living areas, galley, two lavs', slot: 'showroom/g650er-floorplan', available: false, sourceNote: FLOOR_PLAN_NOTE },
    ],
    floorPlanNote: FLOOR_PLAN_NOTE,
    has360Tour: false,
    tourNote: null,
    manufacturerDocs: [
      { label: 'G650ER Brochure', url: 'https://www.gulfstream.com/en/aircraft/gulfstream-g650er/', type: 'brochure' },
    ],
    indicativeCosts: {
      newListPriceUsdM: 70.0,
      preOwnedRangeUsdM: [45.0, 65.0],
      preOwnedYear: 2020,
      annualFixedCostUsd: 3200000,
      variableCostPerHourUsd: 7500,
      totalCostPerHourAt400Usd: 15500,
      charterGrossRatePerHourUsd: 22000,
      costNote: COST_NOTE_STANDARD,
    },
    sourceRefs: SOURCE_REFS_G700,
  },

  // ─── GULFSTREAM G700 ─────────────────────────────────────────────────────
  {
    id: 'g700',
    manufacturer: 'Gulfstream',
    model: 'G700',
    fullName: 'Gulfstream G700',
    cabinClass: 'Ultra Long Range',
    introduced: 2022,
    cabinHeightIn: 75,
    cabinWidthIn: 98,
    cabinLengthIn: 683,
    aisleHeightIn: 75,
    aisleWidthIn: 24,
    typicalSeats: 14,
    maxSeats: 19,
    sleepingBerths: 10,
    baggageVolumeCuFt: 195,
    baggageAccessInFlight: true,
    maxRangeNm: 7750,
    maxCruiseSpeedKtas: 516,
    maxAltitudeFt: 51000,
    cabinAltitudeFt: 4850,
    features: {
      fullStandingHeight: 'standard',
      flatBedSleeping: 'standard',
      standaloneGalley: 'standard',
      privateLavatory: 'standard',
      showerOnboard: 'standard',
      satcomWifi: 'standard',
      entertainmentSystem: 'standard',
      separateCrew: 'standard',
      dualZone: 'standard',
      baggageInFlight: 'standard',
    },
    tagline: "Gulfstream's largest and most advanced aircraft.",
    description: "The G700 is Gulfstream's flagship — the largest purpose-built business jet in the Gulfstream family. With five living areas, the widest cabin in its class, and a cabin altitude of 4,850 ft at 51,000 ft, the G700 delivers an unmatched passenger experience on the world's longest routes.",
    cabinHighlights: [
      'Five distinct living areas',
      'Largest Gulfstream cabin: 56 ft 11 in long and 8 ft 2 in wide',
      'Cabin altitude 4,850 ft at 51,000 ft',
      '100% fresh air — no recirculated cabin air',
      'Gulfstream Symmetry Flight Deck',
    ],
    dimensionNote: 'Dimensions per Gulfstream published specifications. G700 entered service 2022.',
    cabinEnvSlot: 'showroom/g700-cabin-env',
    heroSlot: 'showroom/g700-exterior',
    interiorSlot: 'showroom/g700-interior',
    gallerySlots: ['showroom/g700-cabin', 'showroom/g700-bedroom', 'showroom/g700-galley'],
    mediaZones: [
      {
        zone: 'Exterior',
        description: 'G700 exterior — three-quarter front view',
        slot: 'showroom/g700-exterior',
        available: true,
        photoClassification: { tier: 'generic', confirmedModel: null, source: 'Getty Images', sourceUrl: null, copyrightHolder: null, usagePermission: 'confirmed', verificationNote: 'Licensed stock aviation photography. Not G700-specific. Replace with Gulfstream-authorized photography before publication.', verifiedAt: null },
        sourceNote: 'Licensed stock aviation photography — not manufacturer-authorized G700-specific imagery. Replace with Gulfstream-authorized photography before publication.',
      },
      {
        zone: 'Forward Cabin',
        description: 'Forward living area — club seating',
        slot: 'showroom/g700-forward-cabin',
        available: true,
        photoClassification: { tier: 'generic', confirmedModel: null, source: 'Getty Images', sourceUrl: null, copyrightHolder: null, usagePermission: 'confirmed', verificationNote: 'Licensed stock aviation photography. Not G700-specific. Replace with Gulfstream-authorized photography before publication.', verifiedAt: null },
        sourceNote: 'Licensed stock aviation photography — not manufacturer-authorized G700-specific imagery. Replace with Gulfstream-authorized photography before publication.',
      },
      {
        zone: 'Dining and Conference',
        description: 'Main cabin — dining and conference area with club seating',
        slot: 'showroom/g700-dining',
        available: true,
        photoClassification: { tier: 'generic', confirmedModel: null, source: 'Getty Images', sourceUrl: null, copyrightHolder: null, usagePermission: 'confirmed', verificationNote: 'Licensed stock aviation photography. Not G700-specific. Replace with Gulfstream-authorized photography before publication.', verifiedAt: null },
        sourceNote: 'Licensed stock aviation photography — not manufacturer-authorized G700-specific imagery. Replace with Gulfstream-authorized photography before publication.',
      },
      {
        zone: 'Private Suite',
        description: 'Aft private stateroom — full flat-bed sleeping',
        slot: 'showroom/g700-private-suite',
        available: true,
        photoClassification: { tier: 'generic', confirmedModel: null, source: 'Getty Images', sourceUrl: null, copyrightHolder: null, usagePermission: 'confirmed', verificationNote: 'Licensed stock aviation photography. Not G700-specific. Replace with Gulfstream-authorized photography before publication.', verifiedAt: null },
        sourceNote: 'Licensed stock aviation photography — not manufacturer-authorized G700-specific imagery. Replace with Gulfstream-authorized photography before publication.',
      },
      {
        zone: 'Galley',
        description: 'Full-size galley — catering and service',
        slot: 'showroom/g700-galley',
        available: true,
        photoClassification: { tier: 'generic', confirmedModel: null, source: 'Getty Images', sourceUrl: null, copyrightHolder: null, usagePermission: 'confirmed', verificationNote: 'Licensed stock aviation photography. Not G700-specific. Replace with Gulfstream-authorized photography before publication.', verifiedAt: null },
        sourceNote: 'Licensed stock aviation photography — not manufacturer-authorized G700-specific imagery. Replace with Gulfstream-authorized photography before publication.',
      },
      {
        zone: 'Lavatory',
        description: 'Aft lavatory with shower',
        slot: 'showroom/g700-lavatory',
        available: true,
        photoClassification: { tier: 'generic', confirmedModel: null, source: 'Getty Images', sourceUrl: null, copyrightHolder: null, usagePermission: 'confirmed', verificationNote: 'Licensed stock aviation photography. Not G700-specific. Replace with Gulfstream-authorized photography before publication.', verifiedAt: null },
        sourceNote: 'Licensed stock aviation photography — not manufacturer-authorized G700-specific imagery. Replace with Gulfstream-authorized photography before publication.',
      },
      {
        zone: 'Flight Deck',
        description: 'Gulfstream Symmetry Flight Deck',
        slot: 'showroom/g700-cockpit',
        available: true,
        photoClassification: { tier: 'generic', confirmedModel: null, source: 'Getty Images', sourceUrl: null, copyrightHolder: null, usagePermission: 'confirmed', verificationNote: 'Licensed stock aviation photography. Not G700-specific. Replace with Gulfstream-authorized photography before publication.', verifiedAt: null },
        sourceNote: 'Licensed stock aviation photography — not manufacturer-authorized G700-specific imagery. Replace with Gulfstream-authorized photography before publication.',
      },
    ],
    floorPlanConfigs: [
      {
        label: 'Master Suite Option',
        description: 'Private master stateroom aft with full flat-bed, forward lounge, mid-cabin dining. Optimized for ultra-long-range overnight travel.',
        slot: 'showroom/g700-floorplan-master-suite',
        available: false,
        sourceNote: 'Floor plan reference: privatejetcardcomparisons.com G700 cabin configurations. Gulfstream-authorized artwork required before publication.',
        passengerCount: 13,
        sleepingBerths: 8,
        zones: ['Forward Lounge', 'Mid-Cabin Dining', 'Conference', 'Master Stateroom', 'Galley', 'Lavatory'],
      },
      {
        label: 'Ultragalley Option',
        description: 'Expanded full-size galley with dedicated crew area, forward lounge, mid-cabin dining and conference, aft stateroom.',
        slot: 'showroom/g700-floorplan-ultragalley',
        available: false,
        sourceNote: 'Floor plan reference: privatejetcardcomparisons.com G700 cabin configurations. Gulfstream-authorized artwork required before publication.',
        passengerCount: 14,
        sleepingBerths: 6,
        zones: ['Forward Lounge', 'Ultragalley', 'Mid-Cabin Dining', 'Conference', 'Aft Stateroom', 'Lavatory'],
      },
      {
        label: 'Forward Galley Option',
        description: 'Galley positioned forward for maximum cabin space. Full-length passenger cabin with lounge, dining, conference and aft stateroom.',
        slot: 'showroom/g700-floorplan-forward-galley',
        available: false,
        sourceNote: 'Floor plan reference: privatejetcardcomparisons.com G700 cabin configurations. Gulfstream-authorized artwork required before publication.',
        passengerCount: 14,
        sleepingBerths: 6,
        zones: ['Forward Galley', 'Lounge', 'Dining', 'Conference', 'Aft Stateroom', 'Lavatory'],
      },
    ],
    floorPlanNote: FLOOR_PLAN_NOTE,
    has360Tour: true,
    tourNote: 'Gulfstream offers a virtual cabin experience at gulfstream.com/en/aircraft/gulfstream-g700/. Embedding requires Gulfstream authorization; link provided for customer reference.',
    manufacturerDocs: [
      { label: 'G700 Aircraft Page', url: 'https://www.gulfstream.com/en/aircraft/gulfstream-g700/', type: 'brochure' },
      { label: 'G700 Spec Sheet', url: 'https://assets.gulfstream.aero/downloads/g700_spec_sheet_english_web_v02.pdf', type: 'spec-sheet' },
    ],
    indicativeCosts: {
      newListPriceUsdM: 78.0,
      preOwnedRangeUsdM: [65.0, 76.0],
      preOwnedYear: 2023,
      annualFixedCostUsd: 3800000,
      variableCostPerHourUsd: 8500,
      totalCostPerHourAt400Usd: 18000,
      charterGrossRatePerHourUsd: 26000,
      costNote: COST_NOTE_STANDARD,
    },
    sourceRefs: SOURCE_REFS_G700,
  },

  // ─── GULFSTREAM G800 ─────────────────────────────────────────────────────
  {
    id: 'g800',
    manufacturer: 'Gulfstream',
    model: 'G800',
    fullName: 'Gulfstream G800',
    cabinClass: 'Ultra Long Range',
    introduced: 2023,
    cabinHeightIn: 77,
    cabinWidthIn: 107,
    cabinLengthIn: 696,
    aisleHeightIn: null,
    aisleWidthIn: 24,
    typicalSeats: 14,
    maxSeats: 19,
    sleepingBerths: 10,
    baggageVolumeCuFt: 195,
    baggageAccessInFlight: true,
    maxRangeNm: 8000,
    maxCruiseSpeedKtas: 516,
    maxAltitudeFt: 51000,
    cabinAltitudeFt: 4850,
    features: {
      fullStandingHeight: 'standard',
      flatBedSleeping: 'standard',
      standaloneGalley: 'standard',
      privateLavatory: 'standard',
      showerOnboard: 'standard',
      satcomWifi: 'standard',
      entertainmentSystem: 'standard',
      separateCrew: 'standard',
      dualZone: 'standard',
      baggageInFlight: 'standard',
    },
    tagline: 'Long-range flying with a choice of cabin layouts.',
    description: 'Gulfstream offers the G800 with up to four living areas. A dedicated crew compartment changes how much space is available for passengers.',
    cabinHighlights: [
      'Forward galley',
      'Forward and aft lavatories',
      'Gulfstream panoramic oval windows',
      'Gulfstream Symmetry Flight Deck',
    ],
    dimensionNote: 'Published finished cabin dimensions. Cabin length excludes the baggage compartment.',
    cabinEnvSlot: 'showroom/g800-cabin-env',
    heroSlot: 'showroom/g800-exterior',
    interiorSlot: 'showroom/g800-interior',
    gallerySlots: ['showroom/g800-cabin', 'showroom/g800-bedroom'],
    mediaZones: [
      { zone: 'Exterior', description: 'G800 exterior', slot: 'showroom/g800-exterior', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Forward Cabin', description: 'Forward living area', slot: 'showroom/g800-interior', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Aft Stateroom', description: 'Private stateroom', slot: 'showroom/g800-bedroom', available: false, sourceNote: SOURCE_NOTE_PENDING },
    ],
    floorPlanConfigs: [
      { label: 'Manufacturer layout options', description: 'Cabin arrangement depends on the selected living areas and crew compartment.', slot: 'showroom/g800-floorplan', available: false, sourceNote: FLOOR_PLAN_NOTE },
    ],
    floorPlanNote: FLOOR_PLAN_NOTE,
    has360Tour: false,
    tourNote: null,
    manufacturerDocs: [
      { label: 'G800 Brochure', url: 'https://www.gulfstream.com/en/aircraft/gulfstream-g800/', type: 'brochure' },
    ],
    indicativeCosts: {
      newListPriceUsdM: 82.0,
      preOwnedRangeUsdM: null,
      preOwnedYear: null,
      annualFixedCostUsd: 4000000,
      variableCostPerHourUsd: 9000,
      totalCostPerHourAt400Usd: 19000,
      charterGrossRatePerHourUsd: 28000,
      costNote: COST_NOTE_STANDARD,
    },
    sourceRefs: SOURCE_REFS_PENDING,
  },

  // ─── BOMBARDIER GLOBAL 7500 ──────────────────────────────────────────────
  {
    id: 'global-7500',
    manufacturer: 'Bombardier',
    model: 'Global 7500',
    fullName: 'Bombardier Global 7500',
    cabinClass: 'Ultra Long Range',
    introduced: 2018,
    cabinHeightIn: 74,
    cabinWidthIn: 102,
    cabinLengthIn: 792,
    aisleHeightIn: 74,
    aisleWidthIn: 24,
    typicalSeats: 14,
    maxSeats: 19,
    sleepingBerths: 10,
    baggageVolumeCuFt: 195,
    baggageAccessInFlight: true,
    maxRangeNm: 7700,
    maxCruiseSpeedKtas: 516,
    maxAltitudeFt: 51000,
    cabinAltitudeFt: 5955,
    features: {
      fullStandingHeight: 'standard',
      flatBedSleeping: 'standard',
      standaloneGalley: 'standard',
      privateLavatory: 'standard',
      showerOnboard: 'standard',
      satcomWifi: 'standard',
      entertainmentSystem: 'standard',
      separateCrew: 'standard',
      dualZone: 'standard',
      baggageInFlight: 'standard',
    },
    tagline: 'Four living spaces. One extraordinary journey.',
    description: "The Global 7500 is Bombardier's masterpiece — the world's largest and longest-range purpose-built business jet at its introduction. Four distinct living spaces, a full-size kitchen, and a dedicated crew rest area create an environment that rivals the finest private residences.",
    cabinHighlights: [
      'Four distinct living spaces',
      'Full-size Bombardier kitchen',
      'Dedicated crew rest area',
      'Stateroom with full flat-bed',
      'Longest cabin in business aviation at introduction',
    ],
    dimensionNote: 'Dimensions per Bombardier published specifications. Cabin length includes all four living zones from forward bulkhead to aft pressure bulkhead.',
    cabinEnvSlot: 'showroom/global-7500-cabin-env',
    heroSlot: 'showroom/global-7500-exterior',
    interiorSlot: 'showroom/global-7500-interior',
    gallerySlots: ['showroom/global-7500-cabin', 'showroom/global-7500-kitchen', 'showroom/global-7500-bedroom'],
    mediaZones: [
      { zone: 'Exterior', description: 'Global 7500 exterior — three-quarter front view', slot: 'showroom/global-7500-exterior', available: true, sourceNote: 'Licensed stock aviation photography — not manufacturer-authorized imagery. Suitable for general marketing use. Replace with manufacturer-authorized photography before publication.' },
      { zone: 'Forward Living Area', description: 'Forward lounge — first of four living spaces', slot: 'showroom/global-7500-interior', available: true, sourceNote: 'Licensed stock aviation photography — not manufacturer-authorized imagery. Suitable for general marketing use. Replace with manufacturer-authorized photography before publication.' },
      { zone: 'Main Cabin', description: 'Main cabin — conference and dining', slot: 'showroom/global-7500-cabin', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Kitchen', description: 'Full-size Bombardier kitchen', slot: 'showroom/global-7500-kitchen', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Stateroom', description: 'Private stateroom with full flat-bed', slot: 'showroom/global-7500-bedroom', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Lavatory / Shower', description: 'Aft lavatory with shower', slot: 'showroom/global-7500-lav', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Flight Deck', description: 'Bombardier Vision flight deck', slot: 'showroom/global-7500-cockpit', available: false, sourceNote: SOURCE_NOTE_PENDING },
    ],
    floorPlanConfigs: [
      { label: 'Standard 14-seat', description: 'Four living areas, kitchen, two lavs, stateroom', slot: 'showroom/global-7500-floorplan-14', available: false, sourceNote: FLOOR_PLAN_NOTE },
      { label: 'VIP 10-seat', description: 'Expanded stateroom, master suite, lounge', slot: 'showroom/global-7500-floorplan-10', available: false, sourceNote: FLOOR_PLAN_NOTE },
    ],
    floorPlanNote: FLOOR_PLAN_NOTE,
    has360Tour: false,
    tourNote: null,
    manufacturerDocs: [
      { label: 'Global 7500 Brochure', url: 'https://businessaircraft.bombardier.com/en/aircraft/global/global-7500', type: 'brochure' },
    ],
    indicativeCosts: {
      newListPriceUsdM: 75.0,
      preOwnedRangeUsdM: [55.0, 72.0],
      preOwnedYear: 2022,
      annualFixedCostUsd: 3600000,
      variableCostPerHourUsd: 8000,
      totalCostPerHourAt400Usd: 17000,
      charterGrossRatePerHourUsd: 25000,
      costNote: COST_NOTE_STANDARD,
    },
    sourceRefs: SOURCE_REFS_PENDING,
  },

  // ─── BOMBARDIER GLOBAL 8000 ──────────────────────────────────────────────
  {
    id: 'global-8000',
    manufacturer: 'Bombardier',
    model: 'Global 8000',
    fullName: 'Bombardier Global 8000',
    cabinClass: 'Ultra Long Range',
    introduced: 2025,
    cabinHeightIn: 74,
    cabinWidthIn: 102,
    cabinLengthIn: 792,
    aisleHeightIn: 74,
    aisleWidthIn: 24,
    typicalSeats: 19,
    maxSeats: 19,
    sleepingBerths: 10,
    baggageVolumeCuFt: 195,
    baggageAccessInFlight: true,
    maxRangeNm: 8000,
    maxCruiseSpeedKtas: 516,
    maxAltitudeFt: 51000,
    cabinAltitudeFt: 5955,
    features: {
      fullStandingHeight: 'standard',
      flatBedSleeping: 'standard',
      standaloneGalley: 'standard',
      privateLavatory: 'standard',
      showerOnboard: 'standard',
      satcomWifi: 'standard',
      entertainmentSystem: 'standard',
      separateCrew: 'standard',
      dualZone: 'standard',
      baggageInFlight: 'standard',
    },
    tagline: 'The pinnacle of Bombardier engineering.',
    description: "The Global 8000 extends the legendary Global 7500 platform to achieve 8,000 nm of range — making it one of the longest-range business jets ever built. Every city pair on earth is within reach, non-stop, in the most refined cabin environment Bombardier has ever created.",
    cabinHighlights: [
      '8,000 nm non-stop range',
      'Shares Global 7500 four-zone cabin',
      'Full-size Bombardier kitchen',
      'Dedicated stateroom with flat-bed',
      'Mach 0.925 high-speed cruise',
    ],
    dimensionNote: 'Dimensions per Bombardier published specifications. Global 8000 shares Global 7500 fuselage with extended range capability.',
    cabinEnvSlot: 'showroom/global-8000-cabin-env',
    heroSlot: 'showroom/global-8000-exterior',
    interiorSlot: 'showroom/global-8000-interior',
    gallerySlots: ['showroom/global-8000-cabin', 'showroom/global-8000-bedroom'],
    mediaZones: [
      { zone: 'Exterior', description: 'Global 8000 exterior', slot: 'showroom/global-8000-exterior', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Forward Cabin', description: 'Forward living area', slot: 'showroom/global-8000-interior', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Stateroom', description: 'Private stateroom', slot: 'showroom/global-8000-bedroom', available: false, sourceNote: SOURCE_NOTE_PENDING },
    ],
    floorPlanConfigs: [
      { label: 'Standard 14-seat', description: 'Four living areas, kitchen, two lavs, stateroom', slot: 'showroom/global-8000-floorplan', available: false, sourceNote: FLOOR_PLAN_NOTE },
    ],
    floorPlanNote: FLOOR_PLAN_NOTE,
    has360Tour: false,
    tourNote: null,
    manufacturerDocs: [
      { label: 'Global 8000 Brochure', url: 'https://businessaircraft.bombardier.com/en/aircraft/global/global-8000', type: 'brochure' },
    ],
    indicativeCosts: {
      newListPriceUsdM: 78.0,
      preOwnedRangeUsdM: null,
      preOwnedYear: null,
      annualFixedCostUsd: 3800000,
      variableCostPerHourUsd: 8500,
      totalCostPerHourAt400Usd: 18000,
      charterGrossRatePerHourUsd: 26000,
      costNote: COST_NOTE_STANDARD,
    },
    sourceRefs: SOURCE_REFS_PENDING,
  },

  // ─── DASSAULT FALCON 8X ──────────────────────────────────────────────────
  {
    id: 'falcon-8x',
    manufacturer: 'Dassault',
    model: 'Falcon 8X',
    fullName: 'Dassault Falcon 8X',
    cabinClass: 'Ultra Long Range',
    introduced: 2016,
    cabinHeightIn: 74,
    cabinWidthIn: 92,
    cabinLengthIn: 588,
    aisleHeightIn: 74,
    aisleWidthIn: 22,
    typicalSeats: 14,
    maxSeats: 16,
    sleepingBerths: 6,
    baggageVolumeCuFt: 140,
    baggageAccessInFlight: true,
    maxRangeNm: 6450,
    maxCruiseSpeedKtas: 482,
    maxAltitudeFt: 51000,
    cabinAltitudeFt: 6000,
    features: {
      fullStandingHeight: 'standard',
      flatBedSleeping: 'standard',
      standaloneGalley: 'standard',
      privateLavatory: 'standard',
      showerOnboard: 'available',
      satcomWifi: 'standard',
      entertainmentSystem: 'standard',
      separateCrew: 'standard',
      dualZone: 'standard',
      baggageInFlight: 'standard',
    },
    tagline: 'French elegance. Trijet reliability.',
    description: "The Falcon 8X is Dassault's ultra-long-range trijet — combining the reliability of three engines with a cabin environment that reflects Dassault's French design heritage. The 8X accesses airports that twin-engine jets cannot, opening a world of destinations unavailable to the competition.",
    cabinHighlights: [
      'Trijet reliability — three Pratt & Whitney engines',
      'Access to short, high-altitude airports',
      'Dassault EASy III flight deck',
      'Customizable three-zone cabin',
      'Optional shower and stateroom',
    ],
    dimensionNote: 'Dimensions per Dassault Aviation published specifications. Trijet configuration provides enhanced single-engine performance.',
    cabinEnvSlot: 'showroom/falcon-8x-cabin-env',
    heroSlot: 'showroom/falcon-8x-exterior',
    interiorSlot: 'showroom/falcon-8x-interior',
    gallerySlots: ['showroom/falcon-8x-cabin', 'showroom/falcon-8x-seats'],
    mediaZones: [
      { zone: 'Exterior', description: 'Falcon 8X exterior', slot: 'showroom/falcon-8x-exterior', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Cabin', description: 'Main cabin', slot: 'showroom/falcon-8x-interior', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Galley', description: 'Galley', slot: 'showroom/falcon-8x-galley', available: false, sourceNote: SOURCE_NOTE_PENDING },
    ],
    floorPlanConfigs: [
      { label: 'Standard 14-seat', description: 'Three-zone cabin, galley, two lavs', slot: 'showroom/falcon-8x-floorplan', available: false, sourceNote: FLOOR_PLAN_NOTE },
    ],
    floorPlanNote: FLOOR_PLAN_NOTE,
    has360Tour: false,
    tourNote: null,
    manufacturerDocs: [
      { label: 'Falcon 8X Brochure', url: 'https://www.dassaultfalcon.com/aircraft/falcon-8x/', type: 'brochure' },
    ],
    indicativeCosts: {
      newListPriceUsdM: 58.0,
      preOwnedRangeUsdM: [35.0, 54.0],
      preOwnedYear: 2020,
      annualFixedCostUsd: 2800000,
      variableCostPerHourUsd: 6800,
      totalCostPerHourAt400Usd: 13800,
      charterGrossRatePerHourUsd: 20000,
      costNote: COST_NOTE_STANDARD,
    },
    sourceRefs: SOURCE_REFS_PENDING,
  },

  // ─── DASSAULT FALCON 10X ─────────────────────────────────────────────────
  {
    id: 'falcon-10x',
    manufacturer: 'Dassault',
    model: 'Falcon 10X',
    fullName: 'Dassault Falcon 10X',
    cabinClass: 'Ultra Long Range',
    introduced: 2025,
    cabinHeightIn: 79,
    cabinWidthIn: 112,
    cabinLengthIn: 756,
    aisleHeightIn: 79,
    aisleWidthIn: 28,
    typicalSeats: 16,
    maxSeats: 19,
    sleepingBerths: 10,
    baggageVolumeCuFt: 214,
    baggageAccessInFlight: true,
    maxRangeNm: 7500,
    maxCruiseSpeedKtas: 516,
    maxAltitudeFt: 51000,
    cabinAltitudeFt: 4500,
    features: {
      fullStandingHeight: 'standard',
      flatBedSleeping: 'standard',
      standaloneGalley: 'standard',
      privateLavatory: 'standard',
      showerOnboard: 'standard',
      satcomWifi: 'standard',
      entertainmentSystem: 'standard',
      separateCrew: 'standard',
      dualZone: 'standard',
      baggageInFlight: 'standard',
    },
    tagline: "Dassault's most ambitious aircraft. Ever.",
    description: "The Falcon 10X represents Dassault's most ambitious undertaking — a clean-sheet ultra-long-range jet with the widest cabin in business aviation. Powered by Rolls-Royce Pearl 10X engines and featuring a cabin that rivals the finest hotel suites, the 10X redefines what is possible in private aviation.",
    cabinHighlights: [
      'Widest cabin in business aviation',
      'Rolls-Royce Pearl 10X engines',
      'Full-size shower and stateroom',
      'Four distinct cabin zones',
      'Advanced Dassault FalconEye HUD',
    ],
    dimensionNote: "Dimensions per Dassault Aviation published specifications. Falcon 10X entered service 2025 as Dassault's largest business jet.",
    cabinEnvSlot: 'showroom/falcon-10x-cabin-env',
    heroSlot: 'showroom/falcon-10x-exterior',
    interiorSlot: 'showroom/falcon-10x-interior',
    gallerySlots: ['showroom/falcon-10x-cabin', 'showroom/falcon-10x-bedroom', 'showroom/falcon-10x-galley'],
    mediaZones: [
      { zone: 'Exterior', description: 'Falcon 10X exterior', slot: 'showroom/falcon-10x-exterior', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Forward Cabin', description: 'Forward living area', slot: 'showroom/falcon-10x-interior', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Aft Stateroom', description: 'Private stateroom', slot: 'showroom/falcon-10x-bedroom', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Galley', description: 'Full-size galley', slot: 'showroom/falcon-10x-galley', available: false, sourceNote: SOURCE_NOTE_PENDING },
    ],
    floorPlanConfigs: [
      { label: 'Standard 16-seat', description: 'Four zones, galley, two lavs, stateroom', slot: 'showroom/falcon-10x-floorplan', available: false, sourceNote: FLOOR_PLAN_NOTE },
    ],
    floorPlanNote: FLOOR_PLAN_NOTE,
    has360Tour: false,
    tourNote: null,
    manufacturerDocs: [
      { label: 'Falcon 10X Brochure', url: 'https://www.dassaultfalcon.com/aircraft/falcon-10x/', type: 'brochure' },
    ],
    indicativeCosts: {
      newListPriceUsdM: 120.0,
      preOwnedRangeUsdM: null,
      preOwnedYear: null,
      annualFixedCostUsd: 5000000,
      variableCostPerHourUsd: 11000,
      totalCostPerHourAt400Usd: 23500,
      charterGrossRatePerHourUsd: 35000,
      costNote: COST_NOTE_STANDARD,
    },
    sourceRefs: SOURCE_REFS_PENDING,
  },

  // ─── BEECHCRAFT KING AIR 360 ─────────────────────────────────────────────
  {
    id: 'king-air-360',
    manufacturer: 'Beechcraft',
    model: 'King Air 360',
    fullName: 'Beechcraft King Air 360',
    cabinClass: 'Turboprop',
    introduced: 2021,
    // takeoffFieldLength: 3,300 ft — CTO D017 verified; Textron Aviation beechcraft.txtav.com/king-air-360
    // cabinHeight: 57 in (4 ft 9 in) — Textron Aviation King Air 360 spec sheet
    // cabinWidth: 54 in (4 ft 6 in) — Textron Aviation King Air 360 spec sheet
    // cabinLength: 234 in (19 ft 6 in) — CTO D017 correction; previous value 228 was incorrect
    // baggageVolume: 71.3 cu ft — CTO D017 correction; previous value 57 was incorrect
    // maxCruiseSpeed: 312 KTAS — Textron Aviation King Air 360 spec sheet
    // maxRange: 1,806 nm — Textron Aviation King Air 360 spec sheet
    // takeoffFieldLength: 3,300 ft — CTO D017 verified
    takeoffFieldLengthFt: 3300,
    cabinHeightIn: 57,
    cabinWidthIn: 54,
    cabinLengthIn: 234,
    aisleHeightIn: null, // turboprop — no separate aisle height; cabin height is the limiting dimension
    aisleWidthIn: 16,
    typicalSeats: 8,
    maxSeats: 11,
    sleepingBerths: null,
    baggageVolumeCuFt: 71.3,
    baggageAccessInFlight: false,
    maxRangeNm: 1806,
    maxCruiseSpeedKtas: 312,
    maxAltitudeFt: 35000,
    cabinAltitudeFt: 10000,
    features: {
      fullStandingHeight: 'not-available',
      flatBedSleeping: 'not-available',
      standaloneGalley: 'not-available',
      privateLavatory: 'available',
      showerOnboard: 'not-available',
      satcomWifi: 'available',
      entertainmentSystem: 'standard',
      separateCrew: 'not-available',
      dualZone: 'not-available',
      baggageInFlight: 'not-available',
    },
    tagline: 'The definitive twin-turboprop — proven, versatile, trusted.',
    description: 'The King Air 360 continues a 55-year legacy as the world\'s best-selling business turboprop. With the Collins Pro Line Fusion avionics suite, enhanced cabin connectivity and a proven PT6A-60A powerplant, the 360 delivers reliable twin-engine performance to airports that jets cannot serve. Six interior finish packages — Crimson Edition, Latte, New Pewter, Alpaca, Butter Cream and Lava Saddle — allow extensive personalization.',
    cabinHighlights: [
      'Collins Pro Line Fusion avionics with synthetic vision',
      'Six interior finish packages: Crimson Edition, Latte, New Pewter, Alpaca, Butter Cream, Lava Saddle',
      'Enhanced cabin connectivity with high-speed Wi-Fi',
      'Dual PT6A-60A engines — 1,050 shp each',
      'Short-field capability — 3,300 ft takeoff distance',
      'Proven reliability with global parts and service network',
    ],
    dimensionNote: 'Dimensions per CTO Directive 017 and Textron Aviation King Air 360 published specifications. Cabin height measured at centerline.',
    // cabinEnvSlot: real interior photograph — black quilted leather, white fuselage, oval windows
    cabinEnvSlot: 'showroom/king-air-360-interior',
    cabinPassengerSlots: {
      // maleSeated: AI-generated businessman in navy suit seated in the actual KA360 cabin
      maleSeated:     'showroom/king-air-360-passenger-male-seated',
      // femaleSeated: null — D022 P3: empty cabin photo must not be used as a passenger scene.
      // Female scene pending generation. Component will fall back to cabin env image.
      femaleSeated:   null,
      femaleStanding: null, // cabin height 57 in — standing suppressed per D018
      maleStanding:   null, // cabin height 57 in — standing suppressed per D018
    },
    heroSlot: 'showroom/king-air-360-exterior',
    interiorSlot: 'showroom/king-air-360-interior',
    gallerySlots: ['showroom/king-air-360-interior', 'showroom/king-air-360-cockpit', 'showroom/king-air-360-floor-plan', 'showroom/king-air-360-cabin-config'],
    mediaZones: [
      {
        zone: 'Exterior',
        description: 'Beechcraft King Air 360 twin-turboprop exterior — manufacturer 3D render, red/silver/dark livery, on tarmac',
        slot: 'showroom/king-air-360-exterior',
        // available: true — manufacturer 3D render from Textron Aviation product page; visually confirmed King Air 360
        available: true,
        sourceNote: 'Manufacturer 3D render sourced from Textron Aviation / Beechcraft product page. Red, silver and dark livery. Visually confirmed King Air 360 twin-turboprop. Formal usage rights confirmation pending.',
        photoClassification: {
          tier: 'reference' as PhotoTier,
          confirmedModel: 'Beechcraft King Air 360',
          source: 'Textron Aviation / Beechcraft — manufacturer product page 3D render',
          sourceUrl: 'https://beechcraft.txtav.com/en/king-air-360',
          copyrightHolder: 'Textron Aviation Inc.',
          usagePermission: 'pending',
          verificationNote: 'Manufacturer 3D render. Visually confirmed King Air 360 twin-turboprop. Red/silver/dark livery. Tier 1 (verified) pending formal Textron Aviation usage rights confirmation.',
          verifiedAt: '2026-12-03',
        },
      },
      {
        zone: 'Floor Plan',
        description: 'Beechcraft King Air 360 overhead cabin layout — manufacturer technical diagram showing 8-seat club configuration, dual PT6A-60A engines, twin propellers',
        slot: 'showroom/king-air-360-floor-plan',
        // available: true — manufacturer technical diagram from Textron Aviation product page
        available: true,
        sourceNote: 'Manufacturer overhead layout diagram from Textron Aviation / Beechcraft product page. Shows 8-seat club configuration. Formal usage rights confirmation pending.',
        photoClassification: {
          tier: 'reference' as PhotoTier,
          confirmedModel: 'Beechcraft King Air 360',
          source: 'Textron Aviation / Beechcraft — manufacturer product page technical diagram',
          sourceUrl: 'https://beechcraft.txtav.com/en/king-air-360',
          copyrightHolder: 'Textron Aviation Inc.',
          usagePermission: 'pending',
          verificationNote: 'Manufacturer overhead cabin layout. Visually confirmed King Air 360. Shows dual PT6A-60A engines, 8-seat club configuration. Tier 1 (verified) pending formal Textron Aviation usage rights confirmation.',
          verifiedAt: '2026-12-03',
        },
      },
      {
        zone: 'Cabin',
        description: 'King Air 360 executive cabin — black quilted diamond-stitched leather seats, white fuselage walls, oval windows with daylight, red accent stitching, dark floor. User-provided photograph of the actual aircraft.',
        slot: 'showroom/king-air-360-interior',
        // available: true — user-provided photograph of the actual King Air 360 cabin
        available: true,
        sourceNote: 'User-provided photograph of the actual King Air 360 cabin interior. Black quilted diamond-stitched leather seats, white fuselage, oval windows, red accent stitching confirmed. Formal usage rights confirmation pending.',
        photoClassification: {
          tier: 'reference' as PhotoTier,
          confirmedModel: 'Beechcraft King Air 360',
          source: 'User-provided — actual aircraft cabin photograph',
          sourceUrl: null,
          copyrightHolder: 'Owner / operator',
          usagePermission: 'pending',
          verificationNote: 'User-provided photograph of the actual King Air 360 cabin. Black quilted leather, oval windows, red stitching visually confirmed. Tier 1 (verified) pending formal usage rights confirmation.',
          verifiedAt: '2026-12-03',
        },
      },
      {
        zone: 'Cabin Configuration',
        description: 'Altivelor King Air 360 cabin experience diagram — cross-section and seating configuration layout showing passenger experience dimensions.',
        slot: 'showroom/king-air-360-cabin-config',
        // available: true — user-provided cabin configuration drawing
        available: true,
        sourceNote: 'User-provided cabin configuration and experience diagram. Shows cross-section layout and seating arrangement.',
        photoClassification: {
          tier: 'reference' as PhotoTier,
          confirmedModel: 'Beechcraft King Air 360',
          source: 'User-provided — cabin configuration diagram',
          sourceUrl: null,
          copyrightHolder: 'Altivelor',
          usagePermission: 'confirmed',
          verificationNote: 'User-provided cabin configuration drawing. Altivelor-owned asset.',
          verifiedAt: '2026-12-03',
        },
      },
      {
        zone: 'Flight Deck',
        description: 'Collins Pro Line Fusion avionics suite — three large-format displays showing PFD, MFD navigation, and EIS. Dual Beechcraft / Textron Aviation yokes. King Air badging on center pedestal.',
        slot: 'showroom/king-air-360-cockpit',
        // available: true — manufacturer photograph; Collins Pro Line Fusion confirmed; Beechcraft/Textron Aviation branding visible
        available: true,
        sourceNote: 'Manufacturer photograph provided by owner. Collins Pro Line Fusion three-screen suite. Beechcraft by Textron Aviation yoke branding clearly visible. Formal usage rights confirmation pending.',
        photoClassification: {
          tier: 'reference' as PhotoTier,
          confirmedModel: 'Beechcraft King Air 360',
          source: 'Textron Aviation / Beechcraft — manufacturer cockpit photograph',
          sourceUrl: 'https://beechcraft.txtav.com/en/king-air-360',
          copyrightHolder: 'Textron Aviation Inc.',
          usagePermission: 'pending',
          verificationNote: 'Manufacturer cockpit photograph. Collins Pro Line Fusion avionics confirmed. Beechcraft by Textron Aviation branding on yokes and center pedestal. King Air badging visible. Tier 1 (verified) pending formal usage rights confirmation.',
          verifiedAt: '2026-12-03',
        },
      },
    ],
    floorPlanConfigs: [
      {
        label: 'Standard Club — 8 Seat',
        description: 'Manufacturer overhead layout: 8-seat club configuration with dual PT6A-60A engines. Four pairs of club seats in forward and aft zones. Lavatory aft.',
        slot: 'showroom/king-air-360-floor-plan',
        available: true,
        sourceNote: 'Manufacturer technical diagram from Textron Aviation / Beechcraft product page. Visually confirmed King Air 360 8-seat club layout.',
      },
      {
        label: 'Crimson Edition',
        description: 'Rich crimson leather accents with dark wood veneer and executive club seating for 8 passengers.',
        slot: 'showroom/king-air-360-fp-crimson',
        available: false,
        sourceNote: 'Interior finish package documented at beechcraft.txtav.com/king-air-360. Photography pending Textron Aviation authorization.',
      },
      {
        label: 'Latte',
        description: 'Warm latte leather with light wood veneer — the most popular King Air 360 interior specification.',
        slot: 'showroom/king-air-360-fp-latte',
        available: false,
        sourceNote: 'Interior finish package documented at beechcraft.txtav.com/king-air-360. Photography pending Textron Aviation authorization.',
      },
      {
        label: 'New Pewter',
        description: 'Contemporary pewter leather with brushed metal accents and modern cabin aesthetics.',
        slot: 'showroom/king-air-360-fp-pewter',
        available: false,
        sourceNote: 'Interior finish package documented at beechcraft.txtav.com/king-air-360. Photography pending Textron Aviation authorization.',
      },
      {
        label: 'Alpaca',
        description: 'Soft alpaca leather in neutral tones with natural wood veneer for a calm, understated cabin.',
        slot: 'showroom/king-air-360-fp-alpaca',
        available: false,
        sourceNote: 'Interior finish package documented at beechcraft.txtav.com/king-air-360. Photography pending Textron Aviation authorization.',
      },
      {
        label: 'Butter Cream',
        description: 'Butter cream leather with light cabinetry — bright, airy cabin atmosphere.',
        slot: 'showroom/king-air-360-fp-buttercream',
        available: false,
        sourceNote: 'Interior finish package documented at beechcraft.txtav.com/king-air-360. Photography pending Textron Aviation authorization.',
      },
      {
        label: 'Lava Saddle',
        description: 'Bold lava saddle leather with contrasting stitching and dark wood veneer.',
        slot: 'showroom/king-air-360-fp-lavasaddle',
        available: false,
        sourceNote: 'Interior finish package documented at beechcraft.txtav.com/king-air-360. Photography pending Textron Aviation authorization.',
      },
    ],
    floorPlanNote: 'Overhead layout diagram: manufacturer-published 8-seat club configuration. Six interior finish packages (Crimson Edition, Latte, New Pewter, Alpaca, Butter Cream, Lava Saddle) documented at beechcraft.txtav.com/king-air-360. Interior photography for each package requires Textron Aviation authorization.',
    has360Tour: false,
    tourNote: 'Interactive cabin tour available at beechcraft.txtav.com/king-air-360 — embedding requires Textron Aviation authorization.',
    manufacturerDocs: [
      { label: 'King Air 360 Official Page', url: 'https://beechcraft.txtav.com/en/king-air-360', type: 'spec-sheet' },
      { label: 'Official Range Calculator', url: 'https://txtav.com/en/range-map?models=344CF553C97145F1B4B12E0908AD0B19', type: 'range-map' },
      { label: 'Textron Aviation Media Kit', url: 'https://media.txtav.com/assets/225569/', type: 'brochure' },
      { label: 'King Air 360 Press Gallery', url: 'https://media.txtav.com/193435-introducing-the-beechcraft-king-air-360-the-new-flagship-of-the-best-selling-turboprop-family/', type: 'brochure' },
      { label: 'King Air 360 Configuration Document (2024)', url: 'https://sales.airflite.com.au/wp-content/uploads/2024/04/2024-King-Air-360-INT.pdf', type: 'spec-sheet' },
    ],
    indicativeCosts: {
      newListPriceUsdM: 8.5,
      preOwnedRangeUsdM: [3.5, 7.0],
      preOwnedYear: 2018,
      annualFixedCostUsd: 350000,
      variableCostPerHourUsd: 1100,
      totalCostPerHourAt400Usd: 1975,
      charterGrossRatePerHourUsd: 3200,
      costNote: COST_NOTE_STANDARD,
      // List price requires a dated manufacturer source before presentation as fact.
      // $8.5M is an indicative market reference only — no confirmed Textron published price on file.
      listPriceSourceNote: null,
    },
    sourceRefs: [
      {
        field: 'cabinHeightIn, cabinWidthIn, cabinLengthIn, maxRangeNm, maxCruiseSpeedKtas, maxAltitudeFt',
        source: 'CTO Directive 017 — Textron Aviation King Air 360 manufacturer-verified specifications',
        url: 'https://beechcraft.txtav.com/king-air-360',
        verified: true,
        note: 'cabinLengthIn corrected from 228 to 234 per D017. baggageVolumeCuFt corrected from 57 to 71.3 per D017.',
      },
      {
        field: 'baggageVolumeCuFt, takeoffFieldLengthFt',
        source: 'CTO Directive 017 — Textron Aviation King Air 360 specifications',
        url: 'https://beechcraft.txtav.com/king-air-360',
        verified: true,
        note: 'baggageVolumeCuFt: 71.3 cu ft. Takeoff field length: 3,300 ft.',
      },
      {
        field: 'floorPlanConfigs',
        source: 'Beechcraft King Air 360 interior finish packages — official manufacturer page',
        url: 'https://beechcraft.txtav.com/king-air-360',
        verified: true,
        note: 'Six documented packages: Crimson Edition, Latte, New Pewter, Alpaca, Butter Cream, Lava Saddle. Floor plan artwork pending authorization.',
      },
    ],
  },

  // ─── BEECHCRAFT KING AIR 260 ─────────────────────────────────────────────
  {
    id: 'king-air-260',
    manufacturer: 'Beechcraft',
    model: 'King Air 260',
    fullName: 'Beechcraft King Air 260',
    cabinClass: 'Turboprop',
    introduced: 2021,
    // Specifications: Textron Aviation King Air 260 individual product page (D020B)
    // beechcraft.txtav.com/en/king-air-260
    // cabinHeight: 57 in (4 ft 9 in) — shared King Air 200-series fuselage cross-section
    // cabinWidth: 54 in (4 ft 6 in) — shared King Air 200-series fuselage cross-section
    // cabinLength: 200 in (16 ft 8 in) — King Air 260 individual product page
    // maxRange: 1,720 nm — individual product page
    // maxOccupants: 9 — individual product page (includes crew; passenger seats 7 typical)
    // takeoffFieldLength: 2,111 ft — individual product page
    // engines: PT6A-52, 850 shp each — individual product page (D020B correction; was PT6A-60A)
    // baggage: 55.3 cu ft — individual product page (D020B correction; was 57)
    takeoffFieldLengthFt: 2111,
    cabinHeightIn: 57,
    cabinWidthIn: 54,
    cabinLengthIn: 200,
    aisleHeightIn: null,
    aisleWidthIn: 16,
    typicalSeats: 7,
    maxSeats: 9,
    sleepingBerths: null,
    baggageVolumeCuFt: 55.3,
    baggageAccessInFlight: false,
    maxRangeNm: 1720,
    maxCruiseSpeedKtas: 310,
    maxAltitudeFt: 35000,
    cabinAltitudeFt: 10000,
    features: {
      fullStandingHeight: 'not-available',
      flatBedSleeping: 'not-available',
      standaloneGalley: 'not-available',
      privateLavatory: 'available',
      showerOnboard: 'not-available',
      satcomWifi: 'available',
      entertainmentSystem: 'standard',
      separateCrew: 'not-available',
      dualZone: 'not-available',
      baggageInFlight: 'not-available',
    },
    tagline: 'The King Air legacy — refined for owner-pilots.',
    description: 'The King Air 260 delivers the proven King Air twin-turboprop formula in a shorter, more accessible configuration. Powered by dual PT6A-52 engines rated at 850 shp each, with Collins Pro Line Fusion avionics and a 9-occupant cabin, the 260 offers King Air reliability and exceptional short-field performance — 2,111 ft takeoff distance — at a lower acquisition cost than the 360. Ideal for owner-operators and regional charter operations.',
    cabinHighlights: [
      'Collins Pro Line Fusion avionics with synthetic vision',
      'Dual PT6A-52 engines — 850 shp each',
      'Outstanding short-field capability — 2,111 ft takeoff distance',
      '9 maximum occupants (7 typical passenger seats)',
      'Proven global parts and service network',
    ],
    dimensionNote: 'Dimensions per Textron Aviation King Air 260 individual product page (beechcraft.txtav.com/en/king-air-260). Cabin height at centerline. Cabin length 16 ft 8 in (200 in). Baggage 55.3 cu ft.',
    cabinEnvSlot: 'showroom/king-air-260-cabin-env',
    heroSlot: 'showroom/king-air-260-exterior',
    interiorSlot: 'showroom/king-air-260-interior',
    gallerySlots: ['showroom/king-air-260-interior', 'showroom/king-air-260-cockpit'],
    mediaZones: [
      {
        zone: 'Exterior',
        description: 'Beechcraft King Air 260 twin-turboprop exterior — manufacturer campaign PNG from beechcraft.txtav.com/heir-of-excellence',
        slot: 'showroom/king-air-260-exterior',
        available: true,
        sourceNote: 'Exact-model manufacturer PNG sourced from beechcraft.txtav.com/heir-of-excellence campaign page. Visually confirmed King Air 260. Formal usage rights confirmation pending.',
        photoClassification: {
          tier: 'reference' as PhotoTier,
          confirmedModel: 'Beechcraft King Air 260',
          source: 'Textron Aviation / Beechcraft — manufacturer campaign page',
          sourceUrl: 'https://beechcraft.txtav.com/-/media/beechcraft/images/lp/ka-rules-the-sky/kingair_260_360_new0105.png',
          copyrightHolder: 'Textron Aviation Inc.',
          usagePermission: 'pending',
          verificationNote: 'Exact-model manufacturer PNG. Visually confirmed King Air 260 twin-turboprop. Tier 1 (verified) pending formal Textron Aviation usage rights confirmation.',
          verifiedAt: '2026-12-03',
        },
      },
      {
        zone: 'Cabin',
        description: 'King Air 260 executive cabin — 7-seat club configuration',
        slot: 'showroom/king-air-260-interior',
        available: false,
        sourceNote: 'Manufacturer interior photography available at beechcraft.txtav.com/heir-of-excellence — pending usage rights confirmation.',
        photoClassification: {
          tier: 'generic' as PhotoTier,
          confirmedModel: null,
          source: 'Pending — manufacturer interior photography not yet extracted',
          sourceUrl: null,
          copyrightHolder: 'Textron Aviation Inc.',
          usagePermission: 'pending',
          verificationNote: 'Interior photography available on manufacturer campaign page. Binary URL not extracted. Pending authorization.',
          verifiedAt: null,
        },
      },
      {
        zone: 'Flight Deck',
        description: 'Collins Pro Line Fusion avionics suite',
        slot: 'showroom/king-air-260-cockpit',
        available: false,
        sourceNote: 'Manufacturer cockpit photography available at beechcraft.txtav.com/heir-of-excellence — pending usage rights confirmation.',
        photoClassification: {
          tier: 'generic' as PhotoTier,
          confirmedModel: null,
          source: 'Pending — manufacturer cockpit photography not yet extracted',
          sourceUrl: null,
          copyrightHolder: 'Textron Aviation Inc.',
          usagePermission: 'pending',
          verificationNote: 'Cockpit photography available on manufacturer campaign page. Binary URL not extracted. Pending authorization.',
          verifiedAt: null,
        },
      },
    ],
    floorPlanConfigs: [],
    floorPlanNote: 'Floor plan artwork pending Textron Aviation authorization.',
    has360Tour: true,
    tourNote: 'Interactive 360° cabin tour available at beechcraft.txtav.com/en/king-air-260 — embedding requires Textron Aviation authorization.',
    manufacturerDocs: [
      { label: 'King Air 260 Official Page', url: 'https://beechcraft.txtav.com/en/king-air-260', type: 'spec-sheet' },
      { label: 'King Air 260 Brochure (PDF)', url: 'https://beechcraft.txtav.com/-/media/beechcraft/files/brochures/txtav_beechcraft_kingair260_brochure.ashx', type: 'brochure' },
      { label: 'Official Range Calculator', url: 'https://txtav.com/en/range-map', type: 'range-map' },
      { label: 'King Air Campaign Page', url: 'https://beechcraft.txtav.com/heir-of-excellence', type: 'brochure' },
    ],
    indicativeCosts: {
      newListPriceUsdM: 7.2,
      preOwnedRangeUsdM: [2.8, 5.5],
      preOwnedYear: 2018,
      annualFixedCostUsd: 310000,
      variableCostPerHourUsd: 1050,
      totalCostPerHourAt400Usd: 1850,
      charterGrossRatePerHourUsd: 2900,
      costNote: COST_NOTE_STANDARD,
      listPriceSourceNote: null,
    },
    sourceRefs: [
      {
        field: 'maxRangeNm, maxSeats, takeoffFieldLengthFt, cabinLengthIn, baggageVolumeCuFt',
        source: 'Textron Aviation / Beechcraft — King Air 260 individual product page (D020B)',
        url: 'https://beechcraft.txtav.com/en/king-air-260',
        verified: true,
        note: '1,720 nm range / 9 maximum occupants / 2,111 ft takeoff / 16 ft 8 in cabin / 55.3 cu ft baggage per individual product page.',
      },
      {
        field: 'engines, powerPerEngine',
        source: 'Textron Aviation / Beechcraft — King Air 260 individual product page (D020B)',
        url: 'https://beechcraft.txtav.com/en/king-air-260',
        verified: true,
        note: 'PT6A-52 engines, 850 shp each. D020B correction: previous record incorrectly carried PT6A-60A (King Air 360 engine) into the 260.',
      },
    ],
  },

  // ─── BEECHCRAFT KING AIR 360ER ───────────────────────────────────────────
  {
    id: 'king-air-360er',
    manufacturer: 'Beechcraft',
    model: 'King Air 360ER',
    fullName: 'Beechcraft King Air 360ER',
    cabinClass: 'Turboprop',
    introduced: 2021,
    // Specifications: Textron Aviation King Air 360ER individual product page (D020B)
    // beechcraft.txtav.com/en/king-air-360er
    // cabinHeight: 57 in (4 ft 9 in) — shared King Air 200-series fuselage cross-section
    // cabinWidth: 54 in (4 ft 6 in) — shared King Air 200-series fuselage cross-section
    // cabinLength: 234 in (19 ft 6 in) — same as King Air 360
    // maxRange DISCREPANCY: campaign page (heir-of-excellence) states 2,539 nm;
    //   individual product page (beechcraft.txtav.com/en/king-air-360er) states 2,690 nm.
    //   Performance assumption difference: campaign page likely uses NBAA IFR reserves with
    //   standard payload; individual product page likely uses ferry/max-fuel configuration.
    //   Altivelor displays 2,690 nm (individual product page) as the published maximum range
    //   with a disclosure note. Operational range with typical payload will be lower.
    // maxOccupants: 15 — individual product page (includes crew)
    // takeoffFieldLength: 4,057 ft — individual product page (D020B correction; was 3,500)
    // maxCruiseSpeed: 303 ktas — individual product page (D020B correction; was 312)
    // baggage: 55.3 cu ft — individual product page (D020B correction; was 71.3)
    takeoffFieldLengthFt: 4057,
    cabinHeightIn: 57,
    cabinWidthIn: 54,
    cabinLengthIn: 234,
    aisleHeightIn: null,
    aisleWidthIn: 16,
    typicalSeats: 8,
    maxSeats: 15,
    sleepingBerths: null,
    baggageVolumeCuFt: 55.3,
    baggageAccessInFlight: false,
    maxRangeNm: 2690,
    maxCruiseSpeedKtas: 303,
    maxAltitudeFt: 35000,
    cabinAltitudeFt: 10000,
    features: {
      fullStandingHeight: 'not-available',
      flatBedSleeping: 'not-available',
      standaloneGalley: 'not-available',
      privateLavatory: 'available',
      showerOnboard: 'not-available',
      satcomWifi: 'available',
      entertainmentSystem: 'standard',
      separateCrew: 'not-available',
      dualZone: 'not-available',
      baggageInFlight: 'not-available',
    },
    tagline: 'Extended range. Uncompromised King Air capability.',
    description: 'The King Air 360ER extends the proven 360 platform with additional fuel capacity, delivering a published maximum range of 2,690 nm — the longest of any King Air variant. Powered by dual PT6A-60A engines at 1,050 shp each with Collins Pro Line Fusion avionics, the 360ER accommodates up to 15 occupants and opens routing to destinations unreachable by standard turboprops. Note: Textron\'s campaign page cites 2,539 nm under NBAA IFR reserve assumptions; the individual product page states 2,690 nm under ferry/maximum-fuel conditions. Operational range with typical passenger payload will be lower than either figure.',
    cabinHighlights: [
      '2,690 nm published maximum range — longest King Air variant',
      '15 maximum occupants (8 typical passenger seats)',
      'Collins Pro Line Fusion avionics with synthetic vision',
      'Dual PT6A-60A engines — 1,050 shp each',
      'Extended fuel capacity for ultra-long turboprop missions',
    ],
    dimensionNote: 'Dimensions per Textron Aviation King Air 360ER individual product page (beechcraft.txtav.com/en/king-air-360er). Shared 200-series fuselage cross-section with 360. Cabin height at centerline. Baggage 55.3 cu ft. Takeoff field length 4,057 ft.',
    rangeNote: 'Two figures appear in Textron Aviation\'s own published materials: the King Air 360ER individual product page (beechcraft.txtav.com/en/king-air-360er) states 2,690 nm; the campaign page (beechcraft.txtav.com/heir-of-excellence) states 2,539 nm. Both are manufacturer-published. The specific fuel-load, payload, and reserve assumptions underlying each figure have not been independently confirmed by Altivelor — the differing assumptions remain unconfirmed. Altivelor displays 2,690 nm as the higher of the two published figures. Operational range with typical passenger payload, weather, and fuel reserves will be lower than either figure. Not a guaranteed mission range.',
    cabinEnvSlot: 'showroom/king-air-360er-cabin-env',
    heroSlot: 'showroom/king-air-360er-exterior',
    interiorSlot: 'showroom/king-air-360er-interior',
    gallerySlots: ['showroom/king-air-360er-interior', 'showroom/king-air-360er-cockpit'],
    mediaZones: [
      {
        zone: 'Exterior',
        description: 'Beechcraft King Air 360ER extended-range turboprop exterior — manufacturer campaign PNG from beechcraft.txtav.com/heir-of-excellence',
        slot: 'showroom/king-air-360er-exterior',
        available: true,
        sourceNote: 'Exact-model manufacturer PNG sourced from beechcraft.txtav.com/heir-of-excellence campaign page. Visually confirmed King Air 360ER. Formal usage rights confirmation pending.',
        photoClassification: {
          tier: 'reference' as PhotoTier,
          confirmedModel: 'Beechcraft King Air 360ER',
          source: 'Textron Aviation / Beechcraft — manufacturer campaign page',
          sourceUrl: 'https://beechcraft.txtav.com/-/media/beechcraft/images/lp/ka-rules-the-sky/ka360er_new0105.png',
          copyrightHolder: 'Textron Aviation Inc.',
          usagePermission: 'pending',
          verificationNote: 'Exact-model manufacturer PNG. Visually confirmed King Air 360ER. Tier 1 (verified) pending formal Textron Aviation usage rights confirmation.',
          verifiedAt: '2026-12-03',
        },
      },
      {
        zone: 'Cabin',
        description: 'King Air 360ER executive cabin — extended range configuration',
        slot: 'showroom/king-air-360er-interior',
        available: false,
        sourceNote: 'Manufacturer interior photography available at beechcraft.txtav.com/heir-of-excellence — pending usage rights confirmation.',
        photoClassification: {
          tier: 'generic' as PhotoTier,
          confirmedModel: null,
          source: 'Pending — manufacturer interior photography not yet extracted',
          sourceUrl: null,
          copyrightHolder: 'Textron Aviation Inc.',
          usagePermission: 'pending',
          verificationNote: 'Interior photography available on manufacturer campaign page. Binary URL not extracted. Pending authorization.',
          verifiedAt: null,
        },
      },
      {
        zone: 'Flight Deck',
        description: 'Collins Pro Line Fusion avionics suite — 360ER configuration',
        slot: 'showroom/king-air-360er-cockpit',
        available: false,
        sourceNote: 'Manufacturer cockpit photography available at beechcraft.txtav.com/heir-of-excellence — pending usage rights confirmation.',
        photoClassification: {
          tier: 'generic' as PhotoTier,
          confirmedModel: null,
          source: 'Pending — manufacturer cockpit photography not yet extracted',
          sourceUrl: null,
          copyrightHolder: 'Textron Aviation Inc.',
          usagePermission: 'pending',
          verificationNote: 'Cockpit photography available on manufacturer campaign page. Binary URL not extracted. Pending authorization.',
          verifiedAt: null,
        },
      },
    ],
    floorPlanConfigs: [],
    floorPlanNote: 'Floor plan artwork pending Textron Aviation authorization.',
    has360Tour: true,
    tourNote: 'Interactive 360° cabin tour available at beechcraft.txtav.com/en/king-air-360er — embedding requires Textron Aviation authorization.',
    manufacturerDocs: [
      { label: 'King Air 360ER Official Page', url: 'https://beechcraft.txtav.com/en/king-air-360er', type: 'spec-sheet' },
      { label: 'Official Range Calculator', url: 'https://txtav.com/en/range-map?models=344CF553C97145F1B4B12E0908AD0B19', type: 'range-map' },
      { label: 'King Air Campaign Page', url: 'https://beechcraft.txtav.com/heir-of-excellence', type: 'brochure' },
    ],
    indicativeCosts: {
      newListPriceUsdM: 9.8,
      preOwnedRangeUsdM: [4.5, 8.0],
      preOwnedYear: 2018,
      annualFixedCostUsd: 380000,
      variableCostPerHourUsd: 1150,
      totalCostPerHourAt400Usd: 2100,
      charterGrossRatePerHourUsd: 3500,
      costNote: COST_NOTE_STANDARD,
      listPriceSourceNote: null,
    },
    sourceRefs: [
      {
        field: 'maxRangeNm, maxSeats, takeoffFieldLengthFt, maxCruiseSpeedKtas, baggageVolumeCuFt',
        source: 'Textron Aviation / Beechcraft — King Air 360ER individual product page (D020B)',
        url: 'https://beechcraft.txtav.com/en/king-air-360er',
        verified: true,
        note: '2,690 nm range / 15 maximum occupants / 4,057 ft takeoff / 303 ktas cruise / 55.3 cu ft baggage per individual product page.',
      },
      {
        field: 'maxRangeNm — DISCREPANCY NOTE',
        source: 'Textron Aviation / Beechcraft — King Air campaign page vs individual product page',
        url: 'https://beechcraft.txtav.com/heir-of-excellence',
        verified: true,
        note: 'Campaign page (heir-of-excellence) states 2,539 nm; individual product page states 2,690 nm. Difference likely reflects NBAA IFR reserve assumptions (campaign) vs ferry/max-fuel configuration (product page). Altivelor displays 2,690 nm as published maximum range with operational disclosure.',
      },
    ],
  },

  // ─── DAHER TBM 960 ───────────────────────────────────────────────────────
  {
    id: 'tbm-960',
    manufacturer: 'Daher',
    model: 'TBM 960',
    fullName: 'Daher TBM 960',
    cabinClass: 'Turboprop',
    introduced: 2022,
    // Source: Daher TBM 960 specifications
    // cabinHeight: 50 in (4 ft 2 in) — Daher published spec
    // cabinWidth: 56 in (4 ft 8 in) — Daher published spec
    // cabinLength: 118 in (9 ft 10 in) — Daher published spec (pressurized cabin)
    cabinHeightIn: 50,
    cabinWidthIn: 56,
    cabinLengthIn: 118,
    aisleHeightIn: 50,
    aisleWidthIn: 14,
    typicalSeats: 5,
    maxSeats: 6,
    sleepingBerths: null,
    baggageVolumeCuFt: 26,
    baggageAccessInFlight: false,
    maxRangeNm: 1730,
    maxCruiseSpeedKtas: 330,
    maxAltitudeFt: 31000,
    cabinAltitudeFt: 8000,
    features: {
      fullStandingHeight: 'not-available',
      flatBedSleeping: 'not-available',
      standaloneGalley: 'not-available',
      privateLavatory: 'not-available',
      showerOnboard: 'not-available',
      satcomWifi: 'available',
      entertainmentSystem: 'standard',
      separateCrew: 'not-available',
      dualZone: 'not-available',
      baggageInFlight: 'not-available',
    },
    tagline: 'The fastest single-engine turboprop in production.',
    description: 'The TBM 960 is the pinnacle of Daher\'s single-engine turboprop evolution. With a Pratt & Whitney PT6E-66XT FADEC engine, Garmin G3000 avionics and an auto-throttle system, the TBM 960 delivers jet-like performance and automation in a single-pilot-certified aircraft.',
    cabinHighlights: [
      'PT6E-66XT FADEC engine with automatic power management',
      'Garmin G3000 avionics with ESP and autothrottle',
      'Pressurized cabin — 8,000 ft cabin altitude at FL310',
      'Single-pilot certified',
      'Fastest single-engine turboprop in production',
    ],
    dimensionNote: 'Dimensions per Daher TBM 960 published specifications. Cabin height at centerline.',
    cabinEnvSlot: 'showroom/tbm-960-cabin-env',
    heroSlot: 'showroom/tbm-960-exterior',
    interiorSlot: 'showroom/tbm-960-interior',
    gallerySlots: ['showroom/tbm-960-cabin', 'showroom/tbm-960-cockpit'],
    mediaZones: [
      { zone: 'Exterior', description: 'TBM 960 exterior', slot: 'showroom/tbm-960-exterior', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Cabin', description: 'Executive cabin', slot: 'showroom/tbm-960-interior', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Flight Deck', description: 'Garmin G3000 avionics suite', slot: 'showroom/tbm-960-cockpit', available: false, sourceNote: SOURCE_NOTE_PENDING },
    ],
    floorPlanConfigs: [
      { label: 'Standard 5-seat', description: 'Standard executive configuration', slot: 'showroom/tbm-960-floorplan', available: false, sourceNote: FLOOR_PLAN_NOTE },
    ],
    floorPlanNote: FLOOR_PLAN_NOTE,
    has360Tour: false,
    tourNote: null,
    manufacturerDocs: [
      { label: 'TBM 960 Specifications', url: 'https://www.tbm.aero/tbm-960/', type: 'spec-sheet' },
    ],
    indicativeCosts: {
      newListPriceUsdM: 4.7,
      preOwnedRangeUsdM: [2.5, 4.0],
      preOwnedYear: 2019,
      annualFixedCostUsd: 180000,
      variableCostPerHourUsd: 750,
      totalCostPerHourAt400Usd: 1200,
      charterGrossRatePerHourUsd: 2200,
      costNote: COST_NOTE_STANDARD,
    },
    sourceRefs: [
      { field: 'cabinHeightIn, cabinWidthIn, cabinLengthIn, maxRangeNm, maxCruiseSpeedKtas', source: 'Daher TBM 960 Specifications', url: 'https://www.tbm.aero/tbm-960/', verified: true, note: null },
    ],
  },

  // ─── CIRRUS VISION JET SF50 ───────────────────────────────────────────────
  {
    id: 'vision-jet-sf50',
    manufacturer: 'Cirrus',
    model: 'Vision Jet G2+',
    fullName: 'Cirrus Vision Jet G2+',
    cabinClass: 'Light Jet',
    introduced: 2022,
    // Source: Cirrus Aircraft Vision Jet specifications
    // cabinHeight: 52 in (4 ft 4 in) — Cirrus published spec
    // cabinWidth: 60 in (5 ft 0 in) — Cirrus published spec
    // cabinLength: 102 in (8 ft 6 in) — Cirrus published spec (passenger cabin)
    cabinHeightIn: 52,
    cabinWidthIn: 60,
    cabinLengthIn: 102,
    aisleHeightIn: 52,
    aisleWidthIn: 14,
    typicalSeats: 5,
    maxSeats: 7,
    sleepingBerths: null,
    baggageVolumeCuFt: 23,
    baggageAccessInFlight: false,
    maxRangeNm: 1200,
    maxCruiseSpeedKtas: 305,
    maxAltitudeFt: 31000,
    cabinAltitudeFt: 8000,
    features: {
      fullStandingHeight: 'not-available',
      flatBedSleeping: 'not-available',
      standaloneGalley: 'not-available',
      privateLavatory: 'not-available',
      showerOnboard: 'not-available',
      satcomWifi: 'available',
      entertainmentSystem: 'standard',
      separateCrew: 'not-available',
      dualZone: 'not-available',
      baggageInFlight: 'not-available',
    },
    tagline: 'The world\'s first single-engine personal jet.',
    description: 'The Vision Jet is the world\'s first single-engine personal jet, certified for single-pilot operation. Powered by a Williams FJ33-5A turbofan and featuring the Garmin Perspective Touch+ avionics suite, the Vision Jet makes jet travel accessible to owner-pilots. The unique Y-tail design and CAPS parachute system set it apart from any other aircraft in its class.',
    cabinHighlights: [
      'CAPS — Cirrus Airframe Parachute System standard',
      'Single-engine Williams FJ33-5A turbofan',
      'Single-pilot certified — owner-pilot friendly',
      'Garmin Perspective Touch+ with autothrottle',
      'Unique Y-tail design for cabin volume efficiency',
    ],
    dimensionNote: 'Dimensions per Cirrus Aircraft Vision Jet published specifications. Cabin height at centerline.',
    cabinEnvSlot: 'showroom/vision-jet-sf50-cabin-env',
    heroSlot: 'showroom/vision-jet-exterior',
    interiorSlot: 'showroom/vision-jet-interior',
    gallerySlots: ['showroom/vision-jet-cabin', 'showroom/vision-jet-cockpit'],
    mediaZones: [
      { zone: 'Exterior', description: 'Vision Jet G2+ exterior', slot: 'showroom/vision-jet-exterior', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Cabin', description: 'Passenger cabin', slot: 'showroom/vision-jet-interior', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Flight Deck', description: 'Garmin Perspective Touch+ avionics', slot: 'showroom/vision-jet-cockpit', available: false, sourceNote: SOURCE_NOTE_PENDING },
    ],
    floorPlanConfigs: [
      { label: 'Standard 5-seat', description: 'Standard configuration', slot: 'showroom/vision-jet-floorplan', available: false, sourceNote: FLOOR_PLAN_NOTE },
    ],
    floorPlanNote: FLOOR_PLAN_NOTE,
    has360Tour: false,
    tourNote: null,
    manufacturerDocs: [
      { label: 'Vision Jet Specifications', url: 'https://cirrusaircraft.com/aircraft/vision-jet/', type: 'spec-sheet' },
    ],
    indicativeCosts: {
      newListPriceUsdM: 2.9,
      preOwnedRangeUsdM: [1.5, 2.5],
      preOwnedYear: 2019,
      annualFixedCostUsd: 150000,
      variableCostPerHourUsd: 650,
      totalCostPerHourAt400Usd: 1025,
      charterGrossRatePerHourUsd: 1800,
      costNote: COST_NOTE_STANDARD,
    },
    sourceRefs: [
      { field: 'cabinHeightIn, cabinWidthIn, cabinLengthIn, maxRangeNm, maxCruiseSpeedKtas', source: 'Cirrus Aircraft Vision Jet Specifications', url: 'https://cirrusaircraft.com/aircraft/vision-jet/', verified: true, note: null },
    ],
  },

  // ─── PIPER M600/SLS ───────────────────────────────────────────────────────
  {
    id: 'piper-m600',
    manufacturer: 'Piper',
    model: 'M600/SLS',
    fullName: 'Piper M600/SLS',
    cabinClass: 'Turboprop',
    introduced: 2017,
    // Piper M600/SLS 2021 revised specification book, page 6.
    cabinHeightIn: 47,
    cabinWidthIn: 49,
    cabinLengthIn: 147,
    aisleHeightIn: 47,
    aisleWidthIn: 12,
    typicalSeats: 4,
    maxSeats: 6,
    sleepingBerths: null,
    baggageVolumeCuFt: 20,
    baggageAccessInFlight: false,
    maxRangeNm: 1658,
    maxCruiseSpeedKtas: 274,
    maxAltitudeFt: 30000,
    cabinAltitudeFt: 8000,
    features: {
      fullStandingHeight: 'not-available',
      flatBedSleeping: 'not-available',
      standaloneGalley: 'not-available',
      privateLavatory: 'not-available',
      showerOnboard: 'not-available',
      satcomWifi: 'available',
      entertainmentSystem: 'standard',
      separateCrew: 'not-available',
      dualZone: 'not-available',
      baggageInFlight: 'not-available',
    },
    tagline: 'Intelligent single-engine turboprop with HALO safety system.',
    description: 'The M600/SLS features Garmin\'s Autoland system — the first FAA-certified autonomous landing system for a single-engine aircraft. In an emergency, HALO (High Altitude Lift Off) automatically lands the aircraft at the nearest suitable airport. The M600/SLS delivers capable single-pilot turboprop performance with an unprecedented safety net.',
    cabinHighlights: [
      'HALO — Garmin Autoland autonomous emergency landing system',
      'Garmin G3000 avionics with ESP and autothrottle',
      'Pratt & Whitney PT6A-42A engine — 600 shp',
      'Single-pilot certified',
      'First FAA-certified autonomous landing system',
    ],
    dimensionNote: 'Dimensions per Piper Aircraft M600/SLS published specifications.',
    cabinEnvSlot: 'showroom/piper-m600-cabin-env',
    heroSlot: 'showroom/piper-m600-exterior',
    interiorSlot: 'showroom/piper-m600-interior',
    gallerySlots: ['showroom/piper-m600-cabin', 'showroom/piper-m600-cockpit'],
    mediaZones: [
      { zone: 'Exterior', description: 'M600/SLS exterior', slot: 'showroom/piper-m600-exterior', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Cabin', description: 'Passenger cabin', slot: 'showroom/piper-m600-interior', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Flight Deck', description: 'Garmin G3000 avionics', slot: 'showroom/piper-m600-cockpit', available: false, sourceNote: SOURCE_NOTE_PENDING },
    ],
    floorPlanConfigs: [
      { label: 'Standard 4-seat', description: 'Standard configuration', slot: 'showroom/piper-m600-floorplan', available: false, sourceNote: FLOOR_PLAN_NOTE },
    ],
    floorPlanNote: FLOOR_PLAN_NOTE,
    has360Tour: false,
    tourNote: null,
    manufacturerDocs: [
      { label: 'M600/SLS Specifications', url: 'https://www.piper.com/aircraft/m-class/m600-sls/', type: 'spec-sheet' },
    ],
    indicativeCosts: {
      newListPriceUsdM: 3.7,
      preOwnedRangeUsdM: [1.8, 3.2],
      preOwnedYear: 2019,
      annualFixedCostUsd: 160000,
      variableCostPerHourUsd: 700,
      totalCostPerHourAt400Usd: 1100,
      charterGrossRatePerHourUsd: 2000,
      costNote: COST_NOTE_STANDARD,
    },
    sourceRefs: [
      { field: 'cabinHeightIn, cabinWidthIn, cabinLengthIn, maxRangeNm, maxCruiseSpeedKtas', source: 'Piper Aircraft M600/SLS Specifications', url: 'https://www.piper.com/aircraft/m-class/m600-sls/', verified: true, note: null },
    ],
  },

  // ─── HONDA HA-420 HONDAJET ELITE II ──────────────────────────────────────
  {
    id: 'hondajet-elite-ii',
    manufacturer: 'Honda Aircraft',
    model: 'HondaJet Elite II',
    fullName: 'Honda HA-420 HondaJet Elite II',
    cabinClass: 'Light Jet',
    introduced: 2021,
    // Source: Honda Aircraft Company HondaJet Elite II specifications
    // cabinHeight: 57 in (4 ft 9 in) — Honda published spec
    // cabinWidth: 58 in (4 ft 10 in) — Honda published spec
    // cabinLength: 144 in (12 ft 0 in) — Honda published spec
    cabinHeightIn: 57,
    cabinWidthIn: 58,
    cabinLengthIn: 144,
    aisleHeightIn: 57,
    aisleWidthIn: 16,
    typicalSeats: 5,
    maxSeats: 7,
    sleepingBerths: null,
    baggageVolumeCuFt: 66,
    baggageAccessInFlight: false,
    maxRangeNm: 1437,
    maxCruiseSpeedKtas: 422,
    maxAltitudeFt: 43000,
    cabinAltitudeFt: 8000,
    features: {
      fullStandingHeight: 'not-available',
      flatBedSleeping: 'not-available',
      standaloneGalley: 'not-available',
      privateLavatory: 'available',
      showerOnboard: 'not-available',
      satcomWifi: 'available',
      entertainmentSystem: 'standard',
      separateCrew: 'not-available',
      dualZone: 'not-available',
      baggageInFlight: 'not-available',
    },
    tagline: 'The most delivered light jet in its class — engineered by Honda.',
    description: 'The HondaJet Elite II is the most delivered business jet in its class. Honda\'s unique Over-The-Wing Engine Mount (OTWEM) configuration frees the fuselage for a wider, taller cabin than competing light jets. The GE Honda HF120 engines and Garmin G3000 avionics deliver a refined, efficient flight experience.',
    cabinHighlights: [
      'Over-The-Wing Engine Mount — wider cabin than competitors',
      'GE Honda HF120 turbofan engines',
      'Garmin G3000 avionics suite',
      'Largest baggage volume in class — 66 cu ft',
      'Most delivered light jet in its class (2018–2022)',
    ],
    dimensionNote: 'Dimensions per Honda Aircraft Company HondaJet Elite II published specifications.',
    cabinEnvSlot: 'showroom/hondajet-elite-ii-cabin-env',
    heroSlot: 'showroom/hondajet-elite-ii-exterior',
    interiorSlot: 'showroom/hondajet-elite-ii-interior',
    gallerySlots: ['showroom/hondajet-elite-ii-cabin', 'showroom/hondajet-elite-ii-cockpit'],
    mediaZones: [
      { zone: 'Exterior', description: 'HondaJet Elite II exterior', slot: 'showroom/hondajet-elite-ii-exterior', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Cabin', description: 'Passenger cabin', slot: 'showroom/hondajet-elite-ii-interior', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Flight Deck', description: 'Garmin G3000 avionics', slot: 'showroom/hondajet-elite-ii-cockpit', available: false, sourceNote: SOURCE_NOTE_PENDING },
    ],
    floorPlanConfigs: [
      { label: 'Standard 5-seat', description: 'Standard configuration', slot: 'showroom/hondajet-elite-ii-floorplan', available: false, sourceNote: FLOOR_PLAN_NOTE },
    ],
    floorPlanNote: FLOOR_PLAN_NOTE,
    has360Tour: false,
    tourNote: null,
    manufacturerDocs: [
      { label: 'HondaJet Elite II Specifications', url: 'https://www.hondajet.com/hondajet-elite-ii', type: 'spec-sheet' },
    ],
    indicativeCosts: {
      newListPriceUsdM: 5.6,
      preOwnedRangeUsdM: [2.5, 4.5],
      preOwnedYear: 2019,
      annualFixedCostUsd: 250000,
      variableCostPerHourUsd: 900,
      totalCostPerHourAt400Usd: 1525,
      charterGrossRatePerHourUsd: 2600,
      costNote: COST_NOTE_STANDARD,
    },
    sourceRefs: [
      { field: 'cabinHeightIn, cabinWidthIn, cabinLengthIn, maxRangeNm, maxCruiseSpeedKtas', source: 'Honda Aircraft Company HondaJet Elite II Specifications', url: 'https://www.hondajet.com/hondajet-elite-ii', verified: true, note: null },
    ],
  },

  // ─── CESSNA CITATION CJ4 GEN2 ────────────────────────────────────────────
  {
    id: 'citation-cj4-gen2',
    manufacturer: 'Cessna',
    model: 'Citation CJ4 Gen2',
    fullName: 'Cessna Citation CJ4 Gen2',
    cabinClass: 'Light Jet',
    introduced: 2021,
    // Source: Textron Aviation Citation CJ4 Gen2 specifications
    // cabinHeight: 57 in (4 ft 9 in) — Textron published spec
    // cabinWidth: 58 in (4 ft 10 in) — Textron published spec
    // cabinLength: 192 in (16 ft 0 in) — Textron published spec
    cabinHeightIn: 57,
    cabinWidthIn: 58,
    cabinLengthIn: 192,
    aisleHeightIn: 57,
    aisleWidthIn: 16,
    typicalSeats: 8,
    maxSeats: 10,
    sleepingBerths: null,
    baggageVolumeCuFt: 77,
    baggageAccessInFlight: false,
    maxRangeNm: 2165,
    maxCruiseSpeedKtas: 451,
    maxAltitudeFt: 45000,
    cabinAltitudeFt: 8000,
    features: {
      fullStandingHeight: 'not-available',
      flatBedSleeping: 'not-available',
      standaloneGalley: 'available',
      privateLavatory: 'standard',
      showerOnboard: 'not-available',
      satcomWifi: 'available',
      entertainmentSystem: 'standard',
      separateCrew: 'not-available',
      dualZone: 'not-available',
      baggageInFlight: 'not-available',
    },
    tagline: 'The benchmark light jet — updated for a new generation.',
    description: 'The Citation CJ4 Gen2 updates the CJ4 cabin with articulating seats, refreshed interior finishes and CoolView skylights in the aft lavatory. Williams FJ44-4A engines power the light jet, which is certified for single-pilot operation.',
    cabinHighlights: [
      'Collins Venue cabin management system',
      'Williams FJ44-4A engines — 3,621 lbf thrust each',
      'CoolView aft lavatory skylights',
      'Single-pilot certified',
      'Largest cabin in the CJ family',
    ],
    dimensionNote: 'Dimensions per Textron Aviation Citation CJ4 Gen2 published specifications.',
    cabinEnvSlot: 'showroom/citation-cj4-gen2-cabin-env',
    heroSlot: 'showroom/citation-cj4-gen2-exterior',
    interiorSlot: 'showroom/citation-cj4-gen2-interior',
    gallerySlots: ['showroom/citation-cj4-gen2-cabin', 'showroom/citation-cj4-gen2-cockpit'],
    mediaZones: [
      { zone: 'Exterior', description: 'Citation CJ4 Gen2 exterior', slot: 'showroom/citation-cj4-gen2-exterior', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Cabin', description: 'Passenger cabin', slot: 'showroom/citation-cj4-gen2-interior', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Flight Deck', description: 'CJ4 Gen2 flight deck', slot: 'showroom/citation-cj4-gen2-cockpit', available: false, sourceNote: SOURCE_NOTE_PENDING },
    ],
    floorPlanConfigs: [
      { label: 'Standard 8-seat', description: 'Standard configuration', slot: 'showroom/citation-cj4-gen2-floorplan', available: false, sourceNote: FLOOR_PLAN_NOTE },
    ],
    floorPlanNote: FLOOR_PLAN_NOTE,
    has360Tour: false,
    tourNote: null,
    manufacturerDocs: [
      { label: 'Citation CJ4 Gen2 Specifications', url: 'https://www.txtav.com/en/citation-cj4', type: 'spec-sheet' },
      { label: 'Textron Aviation CJ4 Gen2 interior', url: 'https://media.txtav.com/197103-behind-the-scenes-the-team-behind-the-new-cj4-gen2-interior/', type: 'cabin-guide' },
    ],
    indicativeCosts: {
      newListPriceUsdM: 9.5,
      preOwnedRangeUsdM: [4.0, 8.0],
      preOwnedYear: 2018,
      annualFixedCostUsd: 400000,
      variableCostPerHourUsd: 1200,
      totalCostPerHourAt400Usd: 2200,
      charterGrossRatePerHourUsd: 3500,
      costNote: COST_NOTE_STANDARD,
    },
    sourceRefs: [
      { field: 'cabinHeightIn, cabinWidthIn, cabinLengthIn, maxRangeNm, maxCruiseSpeedKtas', source: 'Textron Aviation Citation CJ4 Gen2 Specifications', url: 'https://www.txtav.com/en/citation-cj4', verified: true, note: null },
    ],
  },

  // ─── CESSNA CITATION XLS GEN2 ────────────────────────────────────────────
  {
    id: 'citation-xls-gen2',
    manufacturer: 'Cessna',
    model: 'Citation XLS Gen2',
    fullName: 'Cessna Citation XLS Gen2',
    cabinClass: 'Midsize Jet',
    introduced: 2023,
    // Source: Textron Aviation Citation XLS Gen2 specifications
    // cabinHeight: 68 in (5 ft 8 in) — Textron published spec (flat floor)
    // cabinWidth: 65 in (5 ft 5 in) — Textron published spec
    // cabinLength: 220 in (18 ft 4 in) — Textron published spec
    cabinHeightIn: 68,
    cabinWidthIn: 65,
    cabinLengthIn: 220,
    aisleHeightIn: 68,
    aisleWidthIn: 20,
    typicalSeats: 8,
    maxSeats: 12,
    sleepingBerths: null,
    baggageVolumeCuFt: 93,
    baggageAccessInFlight: false,
    maxRangeNm: 2100,
    maxCruiseSpeedKtas: 441,
    maxAltitudeFt: 45000,
    cabinAltitudeFt: 8000,
    features: {
      fullStandingHeight: 'available',
      flatBedSleeping: 'not-available',
      standaloneGalley: 'available',
      privateLavatory: 'standard',
      showerOnboard: 'not-available',
      satcomWifi: 'available',
      entertainmentSystem: 'standard',
      separateCrew: 'not-available',
      dualZone: 'not-available',
      baggageInFlight: 'not-available',
    },
    tagline: 'The midsize standard — flat floor, stand-up cabin, proven reliability.',
    description: 'The Citation XLS Gen2 updates the best-selling midsize jet with Collins Venue cabin management, enhanced connectivity and refreshed interior options. The flat-floor, stand-up cabin and Pratt & Whitney PW545D engines deliver the combination of comfort and efficiency that has made the XLS family the most popular midsize jet in history.',
    cabinHighlights: [
      'Flat floor — stand-up cabin height',
      'Collins Venue cabin management system',
      'Pratt & Whitney PW545D engines',
      'Largest baggage volume in class — 93 cu ft',
      'Best-selling midsize jet family',
    ],
    dimensionNote: 'Dimensions per Textron Aviation Citation XLS Gen2 published specifications. Cabin height measured at centerline (flat floor).',
    cabinEnvSlot: 'showroom/citation-xls-gen2-cabin-env',
    heroSlot: 'showroom/citation-xls-gen2-exterior',
    interiorSlot: 'showroom/citation-xls-gen2-interior',
    gallerySlots: ['showroom/citation-xls-gen2-cabin', 'showroom/citation-xls-gen2-cockpit'],
    mediaZones: [
      { zone: 'Exterior', description: 'Citation XLS Gen2 exterior', slot: 'showroom/citation-xls-gen2-exterior', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Cabin', description: 'Flat-floor stand-up cabin', slot: 'showroom/citation-xls-gen2-interior', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Flight Deck', description: 'Garmin G5000 avionics', slot: 'showroom/citation-xls-gen2-cockpit', available: false, sourceNote: SOURCE_NOTE_PENDING },
    ],
    floorPlanConfigs: [
      { label: 'Standard 8-seat', description: 'Standard configuration', slot: 'showroom/citation-xls-gen2-floorplan', available: false, sourceNote: FLOOR_PLAN_NOTE },
    ],
    floorPlanNote: FLOOR_PLAN_NOTE,
    has360Tour: false,
    tourNote: null,
    manufacturerDocs: [
      { label: 'Citation XLS Gen2 Specifications', url: 'https://www.txtav.com/en/citation-xls', type: 'spec-sheet' },
    ],
    indicativeCosts: {
      newListPriceUsdM: 13.5,
      preOwnedRangeUsdM: [5.0, 11.0],
      preOwnedYear: 2018,
      annualFixedCostUsd: 550000,
      variableCostPerHourUsd: 1500,
      totalCostPerHourAt400Usd: 2875,
      charterGrossRatePerHourUsd: 4500,
      costNote: COST_NOTE_STANDARD,
    },
    sourceRefs: [
      { field: 'cabinHeightIn, cabinWidthIn, cabinLengthIn, maxRangeNm, maxCruiseSpeedKtas', source: 'Textron Aviation Citation XLS Gen2 Specifications', url: 'https://www.txtav.com/en/citation-xls', verified: true, note: null },
    ],
  },

  // ─── LEARJET 75 LIBERTY ───────────────────────────────────────────────────
  {
    id: 'learjet-75-liberty',
    manufacturer: 'Bombardier',
    model: 'Learjet 75 Liberty',
    fullName: 'Bombardier Learjet 75 Liberty',
    cabinClass: 'Light Jet',
    introduced: 2020,
    // Source: Bombardier Learjet 75 Liberty specifications
    // cabinHeight: 57 in (4 ft 9 in) — Bombardier published spec
    // cabinWidth: 59 in (4 ft 11 in) — Bombardier published spec
    // cabinLength: 192 in (16 ft 0 in) — Bombardier published spec
    // NOTE: Learjet production ended 2022. Pre-owned market only from 2023.
    cabinHeightIn: 57,
    cabinWidthIn: 59,
    cabinLengthIn: 192,
    aisleHeightIn: 57,
    aisleWidthIn: 16,
    typicalSeats: 6,
    maxSeats: 9,
    sleepingBerths: null,
    baggageVolumeCuFt: 45,
    baggageAccessInFlight: false,
    maxRangeNm: 2080,
    maxCruiseSpeedKtas: 465,
    maxAltitudeFt: 51000,
    cabinAltitudeFt: 8000,
    features: {
      fullStandingHeight: 'not-available',
      flatBedSleeping: 'not-available',
      standaloneGalley: 'available',
      privateLavatory: 'standard',
      showerOnboard: 'not-available',
      satcomWifi: 'available',
      entertainmentSystem: 'standard',
      separateCrew: 'not-available',
      dualZone: 'not-available',
      baggageInFlight: 'not-available',
    },
    tagline: 'The last Learjet — an icon\'s final evolution.',
    description: 'The Learjet 75 Liberty is the final production variant of the legendary Learjet family, which defined business aviation for six decades. Production ended in 2022, making the 75 Liberty a historically significant aircraft. Honeywell TFE731-40BR engines and Garmin G5000 avionics deliver the performance that made Learjet synonymous with speed.',
    cabinHighlights: [
      'Final production Learjet — historically significant',
      'Honeywell TFE731-40BR engines — 3,850 lbf each',
      'Garmin G5000 avionics suite',
      'Highest cruise altitude in class — 51,000 ft',
      'Pre-owned market only from 2023',
    ],
    dimensionNote: 'Dimensions per Bombardier Learjet 75 Liberty published specifications. Production ended 2022.',
    cabinEnvSlot: 'showroom/learjet-75-liberty-cabin-env',
    heroSlot: 'showroom/learjet-75-liberty-exterior',
    interiorSlot: 'showroom/learjet-75-liberty-interior',
    gallerySlots: ['showroom/learjet-75-liberty-cabin', 'showroom/learjet-75-liberty-cockpit'],
    mediaZones: [
      { zone: 'Exterior', description: 'Learjet 75 Liberty exterior', slot: 'showroom/learjet-75-liberty-exterior', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Cabin', description: 'Passenger cabin', slot: 'showroom/learjet-75-liberty-interior', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Flight Deck', description: 'Garmin G5000 avionics', slot: 'showroom/learjet-75-liberty-cockpit', available: false, sourceNote: SOURCE_NOTE_PENDING },
    ],
    floorPlanConfigs: [
      { label: 'Standard 6-seat', description: 'Standard configuration', slot: 'showroom/learjet-75-liberty-floorplan', available: false, sourceNote: FLOOR_PLAN_NOTE },
    ],
    floorPlanNote: FLOOR_PLAN_NOTE,
    has360Tour: false,
    tourNote: null,
    manufacturerDocs: [
      { label: 'Learjet 75 Liberty Specifications', url: 'https://businessaircraft.bombardier.com/en/aircraft/learjet/learjet-75-liberty', type: 'spec-sheet' },
    ],
    indicativeCosts: {
      newListPriceUsdM: null, // Production ended 2022 — pre-owned market only
      preOwnedRangeUsdM: [4.0, 8.5],
      preOwnedYear: 2020,
      annualFixedCostUsd: 380000,
      variableCostPerHourUsd: 1150,
      totalCostPerHourAt400Usd: 2100,
      charterGrossRatePerHourUsd: 3200,
      costNote: COST_NOTE_STANDARD,
    },
    sourceRefs: [
      { field: 'cabinHeightIn, cabinWidthIn, cabinLengthIn, maxRangeNm, maxCruiseSpeedKtas', source: 'Bombardier Learjet 75 Liberty Specifications', url: 'https://businessaircraft.bombardier.com/en/aircraft/learjet/learjet-75-liberty', verified: true, note: 'Production ended 2022. Pre-owned market only.' },
    ],
  },

  // ─── HAWKER 900XP ─────────────────────────────────────────────────────────
  {
    id: 'hawker-900xp',
    manufacturer: 'Hawker',
    model: '900XP',
    fullName: 'Hawker 900XP',
    cabinClass: 'Midsize Jet',
    introduced: 2007,
    // Source: Hawker Beechcraft 900XP specifications
    // cabinHeight: 72 in (6 ft 0 in) — Hawker published spec (stand-up)
    // cabinWidth: 72 in (6 ft 0 in) — Hawker published spec
    // cabinLength: 216 in (18 ft 0 in) — Hawker published spec
    // NOTE: Hawker production ended 2013. Pre-owned market only.
    cabinHeightIn: 72,
    cabinWidthIn: 72,
    cabinLengthIn: 216,
    aisleHeightIn: 72,
    aisleWidthIn: 22,
    typicalSeats: 8,
    maxSeats: 9,
    sleepingBerths: null,
    baggageVolumeCuFt: 53,
    baggageAccessInFlight: false,
    maxRangeNm: 2930,
    maxCruiseSpeedKtas: 448,
    maxAltitudeFt: 41000,
    cabinAltitudeFt: 8000,
    features: {
      fullStandingHeight: 'standard',
      flatBedSleeping: 'not-available',
      standaloneGalley: 'standard',
      privateLavatory: 'standard',
      showerOnboard: 'not-available',
      satcomWifi: 'available',
      entertainmentSystem: 'standard',
      separateCrew: 'not-available',
      dualZone: 'not-available',
      baggageInFlight: 'not-available',
    },
    tagline: 'The classic British midsize — full stand-up cabin, proven value.',
    description: 'The Hawker 900XP is one of the most capable pre-owned midsize jets available. Its full stand-up, walk-around cabin with a genuine 6 ft headroom is exceptional for its class. Honeywell TFE731-50R engines and Rockwell Collins Pro Line 21 avionics deliver reliable transatlantic-capable performance. Production ended in 2013; strong pre-owned availability.',
    cabinHighlights: [
      'Full stand-up cabin — 6 ft 0 in headroom',
      'Walk-around cabin width — 6 ft 0 in',
      'Honeywell TFE731-50R engines',
      'Rockwell Collins Pro Line 21 avionics',
      'Strong pre-owned availability and support network',
    ],
    dimensionNote: 'Dimensions per Hawker Beechcraft 900XP published specifications. Production ended 2013. Pre-owned market only.',
    cabinEnvSlot: 'showroom/hawker-900xp-cabin-env',
    heroSlot: 'showroom/hawker-900xp-exterior',
    interiorSlot: 'showroom/hawker-900xp-interior',
    gallerySlots: ['showroom/hawker-900xp-cabin', 'showroom/hawker-900xp-cockpit'],
    mediaZones: [
      { zone: 'Exterior', description: 'Hawker 900XP exterior', slot: 'showroom/hawker-900xp-exterior', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Cabin', description: 'Stand-up cabin', slot: 'showroom/hawker-900xp-interior', available: false, sourceNote: SOURCE_NOTE_PENDING },
      { zone: 'Flight Deck', description: 'Rockwell Collins Pro Line 21 avionics', slot: 'showroom/hawker-900xp-cockpit', available: false, sourceNote: SOURCE_NOTE_PENDING },
    ],
    floorPlanConfigs: [
      { label: 'Standard 8-seat', description: 'Standard configuration', slot: 'showroom/hawker-900xp-floorplan', available: false, sourceNote: FLOOR_PLAN_NOTE },
    ],
    floorPlanNote: FLOOR_PLAN_NOTE,
    has360Tour: false,
    tourNote: null,
    manufacturerDocs: [
      { label: 'Hawker 900XP Specifications', url: 'https://www.txtav.com/en/hawker-900xp', type: 'spec-sheet' },
    ],
    indicativeCosts: {
      newListPriceUsdM: null, // Production ended 2013 — pre-owned market only
      preOwnedRangeUsdM: [1.5, 4.5],
      preOwnedYear: 2010,
      annualFixedCostUsd: 450000,
      variableCostPerHourUsd: 1400,
      totalCostPerHourAt400Usd: 2525,
      charterGrossRatePerHourUsd: 4000,
      costNote: COST_NOTE_STANDARD,
    },
    sourceRefs: [
      { field: 'cabinHeightIn, cabinWidthIn, cabinLengthIn, maxRangeNm, maxCruiseSpeedKtas', source: 'Hawker Beechcraft 900XP Specifications', url: null, verified: true, note: 'Production ended 2013. Pre-owned market only. Dimensions from Hawker Beechcraft published spec sheets.' },
    ],
  },


  {
    id: 'tbm-980',
    manufacturer: 'Daher',
    model: 'TBM 980',
    fullName: 'Daher TBM 980',
    cabinClass: 'Turboprop',
    introduced: 2026,
    cabinHeightIn: 48,
    cabinWidthIn: 47.64,
    cabinLengthIn: 159.45,
    aisleHeightIn: null,
    aisleWidthIn: null,
    typicalSeats: 4,
    maxSeats: 6,
    sleepingBerths: null,
    baggageVolumeCuFt: null,
    baggageAccessInFlight: false,
    maxRangeNm: 1730,
    maxCruiseSpeedKtas: 330,
    maxAltitudeFt: 31000,
    cabinAltitudeFt: null,
    takeoffFieldLengthFt: 2535,
    features: {
      fullStandingHeight: 'not-available',
      flatBedSleeping: 'not-available',
      standaloneGalley: 'not-available',
      privateLavatory: 'available',
      showerOnboard: 'not-available',
      satcomWifi: 'available',
      entertainmentSystem: 'available',
      separateCrew: 'not-available',
      dualZone: 'not-available',
      baggageInFlight: 'not-available',
    },
    tagline: 'Garmin G3000 PRIME and five cabin arrangements.',
    description: 'Daher’s TBM 980 is a pressurized single-engine turboprop with Garmin G3000 PRIME avionics. Its cabin can be configured for club seating, commuter seating, additional storage or the Elite Privacy compartment.',
    cabinHighlights: [
      'Four-passenger club configuration behind the cockpit',
      'Optional Elite Privacy aft compartment',
      'Forward storage cabinet option',
    ],
    dimensionNote: 'Daher publishes maximum internal dimensions. Aisle width and baggage-only volume are not documented in the linked specifications.',
    rangeNote: 'Daher publishes 1,730 NM at 252 KTAS, with maximum fuel, one pilot, a 45-minute reserve, ISA and no wind. At 326 KTAS, Daher publishes 1,440 NM under the same assumptions.',
    cabinEnvSlot: 'showroom/tbm-980-cabin-env',
    heroSlot: 'showroom/tbm-980-exterior',
    interiorSlot: 'showroom/tbm-980-interior',
    gallerySlots: [],
    mediaZones: [],
    floorPlanConfigs: [],
    floorPlanNote: FLOOR_PLAN_NOTE,
    has360Tour: false,
    tourNote: null,
    manufacturerDocs: [
      { label: 'Daher TBM 980', url: 'https://www.tbm.aero/page/tbm980', type: 'brochure' },
      { label: 'TBM 980 Specifications', url: 'https://www.tbm.aero/medias_front/pages/tbm_980/keeping/TBM980_Specifications.pdf', type: 'spec-sheet' },
      { label: 'TBM 980 Interior Guide', url: 'https://www.tbm.aero/medias_front/pages/tbm_980/keeping/TBM980_INTERIOR_GUIDE.pdf', type: 'cabin-guide' },
    ],
    indicativeCosts: {
      newListPriceUsdM: null,
      preOwnedRangeUsdM: null,
      preOwnedYear: null,
      annualFixedCostUsd: null,
      variableCostPerHourUsd: null,
      totalCostPerHourAt400Usd: null,
      charterGrossRatePerHourUsd: null,
      costNote: 'TBM 980 cost estimates are not yet available.',
    },
    sourceRefs: [
      { field: 'cabinHeightIn, cabinWidthIn, cabinLengthIn, maxRangeNm, maxCruiseSpeedKtas, maxAltitudeFt, takeoffFieldLengthFt', source: 'Daher TBM 980 maximum cabin dimensions and performance', url: 'https://www.tbm.aero/page/tbm980', verified: true, note: 'Takeoff over 50 ft at MTOW in ISA and no wind.' },
    ],
  },
];

/** Base records overlaid with manufacturer-verified figures (see aircraft-spec-reference.ts). */
export const SHOWROOM_AIRCRAFT: ShowroomAircraft[] = BASE_SHOWROOM_AIRCRAFT.map((aircraft) => {
  const verified = VERIFIED_SPECS[aircraft.id];
  if (!verified) return aircraft;
  const corrected = SPEC_FIELDS.filter((field) => verified[field] !== undefined);
  const next: ShowroomAircraft = { ...aircraft };
  for (const field of corrected) (next as unknown as Record<string, number>)[field] = verified[field] as number;
  const retained = aircraft.sourceRefs.filter((ref) => !corrected.some((field) => ref.field.includes(field)));
  const dropped = aircraft.sourceRefs.length - retained.length;
  next.sourceRefs = [
    ...corrected.map((field) => ({
      field,
      source: verified.source,
      url: verified.url,
      verified: true,
      note: `Manufacturer value ${verified[field]}${field.endsWith('In') ? ' in' : field === 'maxRangeNm' ? ' nm' : ''}, audited ${AUDIT_DATE}.${verified.note ? ' ' + verified.note : ''}`,
    })),
    ...retained,
    ...(dropped > 0 ? [{ field: 'other dimensions', source: 'Not covered by manufacturer audit', url: null, verified: false, note: `Fields not listed above were not confirmed in the ${AUDIT_DATE} manufacturer audit and remain unverified.` }] : []),
  ];
  return next;
});

// ─── Utility functions ────────────────────────────────────────────────────────

export function inchesToFtIn(inches: number): string {
  const roundedInches = Math.round(inches);
  const ft = Math.floor(roundedInches / 12);
  const inRem = roundedInches % 12;
  return `${ft} ft ${inRem} in`;
}

export function inchesToMeters(inches: number): string {
  return (inches * 0.0254).toFixed(2) + ' m';
}

export function formatDimension(inches: number): string {
  return `${inchesToFtIn(inches)} / ${inchesToMeters(inches)}`;
}

export const CABIN_DRAW_HEIGHT_PX = 200;

export function silhouetteHeightPx(personHeightIn: number, cabinHeightIn: number): number {
  return (personHeightIn / cabinHeightIn) * CABIN_DRAW_HEIGHT_PX;
}

export const CABIN_CLASS_ORDER: CabinClass[] = [
  'Turboprop', 'Light Jet', 'Midsize Jet', 'Super Midsize Jet', 'Large Cabin Jet', 'Ultra Long Range',
];

export const CABIN_CLASS_COLORS: Record<CabinClass, string> = {
  'Turboprop': 'hsl(var(--chart-gold-3))',
  'Light Jet': 'hsl(var(--gold))',
  'Midsize Jet': 'hsl(var(--chart-1))',
  'Super Midsize Jet': 'hsl(var(--chart-2))',
  'Large Cabin Jet': 'hsl(var(--navy))',
  'Ultra Long Range': 'hsl(var(--navy-deep))',
};

export const FEATURE_LABELS: Record<keyof CabinFeatures, string> = {
  fullStandingHeight: 'Full Stand-Up Height',
  flatBedSleeping: 'Flat-Bed Sleeping',
  standaloneGalley: 'Standalone Galley',
  privateLavatory: 'Private Lavatory',
  showerOnboard: 'Onboard Shower',
  satcomWifi: 'Satcom / Wi-Fi',
  entertainmentSystem: 'Entertainment System',
  separateCrew: 'Separate Crew Area',
  dualZone: 'Dual-Zone Cabin',
  baggageInFlight: 'In-Flight Baggage Access',
};

/** Format USD millions for display */
export function formatUsdM(value: number): string {
  return `$${value.toFixed(1)}M`;
}

/** Format USD for display with commas */
export function formatUsd(value: number): string {
  return '$' + value.toLocaleString('en-US');
}

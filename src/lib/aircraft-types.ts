export interface Aircraft {
  id: number;
  manufacturer: string;
  model: string;
  year: number;
  askingPrice: string | null;
  priceOnRequest: boolean;
  estimatedAnnualFixedCost: string | null;
  estimatedDryHourlyCost: string | null;
  estimatedWetHourlyCost: string | null;
  estimatedAnnualCharterRevenue: string | null;
  estimatedNetAnnualCost: string | null;
  engineMake: string | null;
  engineModel: string | null;
  apuMake: string | null;
  apuModel: string | null;
  passengerCapacity: number | null;
  sleepingCapacity: number | null;
  cabinHeightIn: string | null;
  cabinWidthIn: string | null;
  cabinLengthIn: string | null;
  cabinClass: string | null;
  maxRangeNm: number | null;
  maxCruiseSpeedKtas: number | null;
  maxAltitudeFt: number | null;
  locationCity: string | null;
  locationCountry: string | null;
  locationRegion: string | null;
  availabilityStatus: string | null;
  availableFrom: string | null;
  altivelorVerified: boolean;
  listingType: string;
  featuredListing: boolean;
  /** Catalog aircraft this listing illustrates; set only on synthetic demonstration listings. */
  showroomId?: string;
  /** True for synthetic academic-demonstration listings, which are never real inventory. */
  syntheticDemo?: boolean;
}

export interface AircraftListResponse {
  data: Aircraft[];
  regions?: { name: string | null; count: number }[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
}

export interface AircraftFilters {
  manufacturer?: string;
  model?: string;
  cabin_class?: string;
  min_price?: string;
  max_price?: string;
  min_year?: string;
  max_year?: string;
  min_range?: string;
  max_range?: string;
  min_passengers?: string;
  min_cabin_height?: string;
  min_cabin_width?: string;
  sort?: string;
  ids?: string;
  location_region?: string;
  location_country?: string;
  altivelor_verified?: string;
  search?: string;
  page?: string;
  limit?: string;
}

export function formatPrice(aircraft: Aircraft): string {
  if (aircraft.priceOnRequest) return 'Price on Request';
  if (!aircraft.askingPrice) return 'Price on Request';
  const n = parseFloat(aircraft.askingPrice);
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  return `$${n.toLocaleString()}`;
}

export function formatInches(inches: string | null, _label: string): string {
  if (!inches) return '—';
  const n = parseFloat(inches);
  const ft = Math.floor(n / 12);
  const inRem = Math.round(n % 12);
  const m = (n * 0.0254).toFixed(2);
  return `${ft} ft ${inRem} in / ${m} m`;
}

export function formatHours(hours: string | null): string {
  if (!hours) return '—';
  return `${parseFloat(hours).toLocaleString()} hrs`;
}

export const MANUFACTURERS = [
  'Gulfstream', 'Bombardier', 'Dassault', 'Embraer',
  'Cessna', 'Beechcraft', 'Pilatus', 'Daher', 'Piper', 'Cirrus',
  'Honda Aircraft', 'HondaJet', 'Hawker', 'Airbus', 'Boeing',
];

export const CABIN_CLASSES = [
  'Light', 'Midsize', 'Super Midsize', 'Large Cabin',
  'Ultra Long Range', 'Turboprop', 'Airliner VIP',
];

export const REGIONS = [
  'North America', 'Europe', 'Middle East', 'Asia Pacific',
  'South America', 'Africa', 'Oceania',
];

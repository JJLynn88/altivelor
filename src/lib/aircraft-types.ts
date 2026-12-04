export interface Aircraft {
  id: number;
  manufacturer: string;
  model: string;
  year: number;
  serialNumber: string | null;
  registrationNumber: string | null;
  askingPrice: string | null;
  priceOnRequest: boolean;
  estimatedAnnualFixedCost: string | null;
  estimatedDryHourlyCost: string | null;
  estimatedWetHourlyCost: string | null;
  estimatedAnnualCharterRevenue: string | null;
  estimatedNetAnnualCost: string | null;
  totalAirframeHours: string | null;
  totalLandings: number | null;
  totalCycles: number | null;
  engineMake: string | null;
  engineModel: string | null;
  engine1Hours: string | null;
  engine2Hours: string | null;
  engine3Hours: string | null;
  engine4Hours: string | null;
  engineMaintenanceProgram: string | null;
  apuMake: string | null;
  apuModel: string | null;
  apuHours: string | null;
  apuMaintenanceProgram: string | null;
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
  offMarket: boolean;
  maintenanceNotes: string | null;
  damageHistory: boolean;
  damageHistoryNotes: string | null;
  previousOwners: number | null;
  operatingHistory: string | null;
  photos: string[];
  interiorPhotos: string[];
  floorPlanUrl: string | null;
  manufacturerPhotoUrl: string | null;
  altivelorVerified: boolean;
  verifiedAt: string | null;
  verifiedBy: string | null;
  status: string;
  listingType: string;
  featuredListing: boolean;
  sellerName: string | null;
  sellerContact: string | null;
  sellerNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AircraftListResponse {
  data: Aircraft[];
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
  min_hours?: string;
  max_hours?: string;
  location_region?: string;
  location_country?: string;
  damage_history?: string;
  altivelor_verified?: string;
  off_market?: string;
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

export function formatInches(inches: string | null, label: string): string {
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
  'Cessna', 'Pilatus', 'HondaJet', 'Airbus', 'Boeing',
];

export const CABIN_CLASSES = [
  'Light', 'Midsize', 'Super Midsize', 'Large Cabin',
  'Ultra Long Range', 'Airliner VIP',
];

export const REGIONS = [
  'North America', 'Europe', 'Middle East', 'Asia Pacific',
  'South America', 'Africa', 'Oceania',
];

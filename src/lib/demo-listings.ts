import type { Aircraft, AircraftFilters, AircraftListResponse } from './aircraft-types';
import { SHOWROOM_AIRCRAFT, type CabinClass, type ShowroomAircraft } from './showroom-data';

/**
 * Synthetic listings for the academic demonstration (see demo-mode.ts).
 *
 * Every record is generated from the static showroom catalog with invented years, locations and
 * indicative prices. They are never written to the database, never marked verified, carry no serial
 * or registration, and are only served when demonstration mode is enabled.
 */
export const DEMO_LISTING_ID_BASE = 9001;

const EXCHANGE_CLASS: Record<CabinClass, string> = {
  Turboprop: 'Turboprop',
  'Light Jet': 'Light',
  'Midsize Jet': 'Midsize',
  'Super Midsize Jet': 'Super Midsize',
  'Large Cabin Jet': 'Large Cabin',
  'Ultra Long Range': 'Ultra Long Range',
};

const LOCATIONS: { city: string; country: string; region: string }[] = [
  { city: 'Teterboro', country: 'United States', region: 'North America' },
  { city: 'Geneva', country: 'Switzerland', region: 'Europe' },
  { city: 'Dubai', country: 'United Arab Emirates', region: 'Middle East' },
  { city: 'Farnborough', country: 'United Kingdom', region: 'Europe' },
  { city: 'Singapore', country: 'Singapore', region: 'Asia Pacific' },
  { city: 'Van Nuys', country: 'United States', region: 'North America' },
  { city: 'Nice', country: 'France', region: 'Europe' },
  { city: 'Sydney', country: 'Australia', region: 'Oceania' },
  { city: 'São Paulo', country: 'Brazil', region: 'South America' },
  { city: 'Palm Beach', country: 'United States', region: 'North America' },
  { city: 'Hong Kong', country: 'China', region: 'Asia Pacific' },
  { city: 'Johannesburg', country: 'South Africa', region: 'Africa' },
];

const CURRENT_YEAR = 2026;
const money = (value: number) => String(Math.round(value));

function indicativePriceUsd(aircraft: ShowroomAircraft, year: number): number | null {
  const { preOwnedRangeUsdM, newListPriceUsdM } = aircraft.indicativeCosts;
  const age = CURRENT_YEAR - year;
  if (preOwnedRangeUsdM) {
    const mid = (preOwnedRangeUsdM[0] + preOwnedRangeUsdM[1]) / 2;
    return Math.round((mid * (1 - 0.01 * (age - 3))) * 10) / 10 * 1_000_000;
  }
  if (newListPriceUsdM) return Math.round(newListPriceUsdM * Math.max(0.55, 1 - 0.05 * age) * 10) / 10 * 1_000_000;
  return null;
}

function toListing(aircraft: ShowroomAircraft, index: number): Aircraft {
  const year = Math.min(CURRENT_YEAR, Math.max(aircraft.introduced + 1, 2017) + (index % 5));
  const location = LOCATIONS[(index * 5 + 3) % LOCATIONS.length]!;
  const price = indicativePriceUsd(aircraft, year);
  const costs = aircraft.indicativeCosts;
  const fixed = costs.annualFixedCostUsd;
  const variable = costs.variableCostPerHourUsd;
  const total = costs.totalCostPerHourAt400Usd;
  const charterRevenue = costs.charterGrossRatePerHourUsd ? costs.charterGrossRatePerHourUsd * 150 * 0.35 : null;
  const net = fixed != null && total != null ? fixed + total * 400 - (charterRevenue ?? 0) : null;

  return {
    id: DEMO_LISTING_ID_BASE + index,
    showroomId: aircraft.id,
    syntheticDemo: true,
    manufacturer: aircraft.manufacturer,
    model: aircraft.model,
    year,
    askingPrice: price != null && index % 7 !== 3 ? money(price) : null,
    priceOnRequest: price == null || index % 7 === 3,
    estimatedAnnualFixedCost: fixed != null ? money(fixed) : null,
    estimatedDryHourlyCost: variable != null ? money(variable) : null,
    estimatedWetHourlyCost: total != null ? money(total) : null,
    estimatedAnnualCharterRevenue: charterRevenue != null ? money(charterRevenue) : null,
    estimatedNetAnnualCost: net != null ? money(net) : null,
    engineMake: null,
    engineModel: null,
    apuMake: null,
    apuModel: null,
    passengerCapacity: aircraft.typicalSeats,
    sleepingCapacity: aircraft.sleepingBerths,
    cabinHeightIn: String(aircraft.cabinHeightIn),
    cabinWidthIn: String(aircraft.cabinWidthIn),
    cabinLengthIn: String(aircraft.cabinLengthIn),
    cabinClass: EXCHANGE_CLASS[aircraft.cabinClass],
    maxRangeNm: aircraft.maxRangeNm,
    maxCruiseSpeedKtas: aircraft.maxCruiseSpeedKtas,
    maxAltitudeFt: aircraft.maxAltitudeFt,
    locationCity: location.city,
    locationCountry: location.country,
    locationRegion: location.region,
    availabilityStatus: 'Demonstration listing',
    availableFrom: null,
    altivelorVerified: false,
    listingType: 'demonstration',
    featuredListing: index < 6,
  };
}

export const DEMO_LISTINGS: Aircraft[] = SHOWROOM_AIRCRAFT.map(toListing);

export function getDemoListing(id: number | string): Aircraft | null {
  const numeric = Number(id);
  return DEMO_LISTINGS.find((listing) => listing.id === numeric) ?? null;
}

export function getDemoListings(ids: (number | string)[]): Aircraft[] {
  return ids.map(getDemoListing).filter((listing): listing is Aircraft => listing !== null);
}

const same = (a: string | null | undefined, b: string) => (a ?? '').toLowerCase() === b.toLowerCase();
const num = (value: string | undefined) => (value ? Number(value) : null);

export function queryDemoListings(filters: AircraftFilters): AircraftListResponse {
  const minPrice = num(filters.min_price);
  const maxPrice = num(filters.max_price);
  const minYear = num(filters.min_year);
  const maxYear = num(filters.max_year);
  const minRange = num(filters.min_range);
  const maxRange = num(filters.max_range);
  const minPassengers = num(filters.min_passengers);
  const search = filters.search?.trim().toLowerCase();

  const ids = filters.ids?.split(',').map(Number);
  const minCabinHeight = num(filters.min_cabin_height);
  const minCabinWidth = num(filters.min_cabin_width);
  const matches = DEMO_LISTINGS.filter((listing) => {
    const price = listing.askingPrice && !listing.priceOnRequest ? Number(listing.askingPrice) : null;
    if (ids && !ids.includes(listing.id)) return false;
    if (minCabinHeight != null && (listing.cabinHeightIn == null || Number(listing.cabinHeightIn) < minCabinHeight)) return false;
    if (minCabinWidth != null && (listing.cabinWidthIn == null || Number(listing.cabinWidthIn) < minCabinWidth)) return false;
    if (filters.manufacturer && !same(listing.manufacturer, filters.manufacturer) && !(filters.manufacturer === 'HondaJet' && listing.manufacturer === 'Honda Aircraft')) return false;
    if (filters.model && !listing.model.toLowerCase().includes(filters.model.toLowerCase())) return false;
    if (filters.cabin_class && !same(listing.cabinClass, filters.cabin_class)) return false;
    if (filters.location_region && !same(listing.locationRegion, filters.location_region)) return false;
    if (filters.location_country && !same(listing.locationCountry, filters.location_country)) return false;
    if (filters.altivelor_verified !== undefined && listing.altivelorVerified !== (filters.altivelor_verified === 'true')) return false;
    if (minPrice != null && (price == null || price < minPrice)) return false;
    if (maxPrice != null && (price == null || price > maxPrice)) return false;
    if (minYear != null && listing.year < minYear) return false;
    if (maxYear != null && listing.year > maxYear) return false;
    if (minRange != null && (listing.maxRangeNm == null || listing.maxRangeNm < minRange)) return false;
    if (maxRange != null && (listing.maxRangeNm == null || listing.maxRangeNm > maxRange)) return false;
    if (minPassengers != null && (listing.passengerCapacity == null || listing.passengerCapacity < minPassengers)) return false;
    if (search) {
      const haystack = `${listing.manufacturer} ${listing.model} ${listing.cabinClass} ${listing.locationCity} ${listing.locationCountry}`.toLowerCase();
      if (!haystack.includes(search)) return false;
    }
    return true;
  }).sort((a, b) => {
    const price = (listing: Aircraft) => listing.priceOnRequest || listing.askingPrice == null
      ? Number.MAX_SAFE_INTEGER : Number(listing.askingPrice);
    const primary = filters.sort === 'price' ? price(a) - price(b)
      : filters.sort === 'range' ? (b.maxRangeNm ?? -1) - (a.maxRangeNm ?? -1)
        : filters.sort === 'newest' ? 0 : Number(b.featuredListing) - Number(a.featuredListing);
    return primary || b.year - a.year || a.id - b.id;
  });

  const regions = new Map<string | null, number>();
  for (const listing of matches) {
    regions.set(listing.locationRegion, (regions.get(listing.locationRegion) ?? 0) + 1);
  }
  const limit = Math.max(1, Number(filters.limit) || 12);
  const page = Math.max(1, Number(filters.page) || 1);
  return {
    regions: Array.from(regions, ([name, count]) => ({ name, count })),
    data: matches.slice((page - 1) * limit, page * limit),
    pagination: { total: matches.length, page, limit, pages: Math.max(1, Math.ceil(matches.length / limit)) },
  };
}

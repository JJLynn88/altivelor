import type { AircraftFilters } from './aircraft-types';

export const collectionFilterLabels = {
  search: 'Search', manufacturer: 'Manufacturer', model: 'Model',
  cabin_class: 'Cabin class', location_region: 'Region', location_country: 'Country',
  min_year: 'Earliest year', max_year: 'Latest year',
  min_price: 'Minimum price (USD)', max_price: 'Maximum price (USD)',
  min_range: 'Minimum range (nm)', max_range: 'Maximum range (nm)',
  min_passengers: 'Minimum passengers', min_cabin_height: 'Minimum cabin height (in)',
  min_cabin_width: 'Minimum cabin width (in)', altivelor_verified: 'Verification',
} satisfies Partial<Record<keyof AircraftFilters, string>>;

export const collectionFilterKeys = Object.keys(collectionFilterLabels) as (keyof typeof collectionFilterLabels)[];
const sortOptions = ['featured', 'newest', 'range', 'price'];

export function readCollectionFilters(params: URLSearchParams): AircraftFilters {
  const filters: AircraftFilters = { page: '1', limit: '12' };
  for (const key of collectionFilterKeys) {
    const value = params.get(key === 'search' ? 'q' : key)?.trim().slice(0, 120);
    if (key === 'altivelor_verified' && value !== 'true') continue;
    if (value) filters[key] = value;
  }
  const page = params.get('page');
  if (page && /^[1-9]\d{0,6}$/.test(page)) filters.page = page;
  const sort = params.get('sort');
  if (sort && sortOptions.includes(sort)) filters.sort = sort;
  return filters;
}

export function collectionParams(filters: AircraftFilters): URLSearchParams {
  const params = new URLSearchParams();
  for (const key of collectionFilterKeys) {
    const value = filters[key]?.trim();
    if (value) params.set(key === 'search' ? 'q' : key, value);
  }
  if (filters.page && filters.page !== '1') params.set('page', filters.page);
  if (filters.sort && filters.sort !== 'featured') params.set('sort', filters.sort);
  return params;
}

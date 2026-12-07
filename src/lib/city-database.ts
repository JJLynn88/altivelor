/**
 * City database for Altivelor Mission Studio.
 *
 * Cities are identified by their metropolitan area name and country.
 * Coordinates are the geographic center of the metropolitan area,
 * suitable for great-circle distance calculations between cities.
 *
 * These are NOT airport coordinates. The actual departure and arrival
 * airports serving each city will vary based on aircraft type, operator
 * preference and available FBO facilities.
 *
 * Sources: Geographic coordinates from standard geographic references.
 * All coordinates are WGS84 decimal degrees.
 */

export interface City {
  id: string;
  name: string;
  state?: string;
  country: string;
  countryCode: string;
  lat: number;
  lon: number;
  airportElevationFt?: number | null;
  region?: 'North America' | 'Europe' | 'Middle East' | 'Asia Pacific' | 'Latin America' | 'Africa';
  /** Approximate timezone offset from UTC (hours) — for display only */
  utcOffset?: number;
}

export const CITIES: City[] = [
  // ─── United States ────────────────────────────────────────────────────────
  { id: 'nashville-tn', name: 'Nashville', state: 'TN', country: 'United States', countryCode: 'US', lat: 36.1627, lon: -86.7816, region: 'North America', utcOffset: -6 },
  { id: 'new-york-ny', name: 'New York', state: 'NY', country: 'United States', countryCode: 'US', lat: 40.7128, lon: -74.0060, region: 'North America', utcOffset: -5 },
  { id: 'los-angeles-ca', name: 'Los Angeles', state: 'CA', country: 'United States', countryCode: 'US', lat: 34.0522, lon: -118.2437, region: 'North America', utcOffset: -8 },
  { id: 'miami-fl', name: 'Miami', state: 'FL', country: 'United States', countryCode: 'US', lat: 25.7617, lon: -80.1918, region: 'North America', utcOffset: -5 },
  { id: 'chicago-il', name: 'Chicago', state: 'IL', country: 'United States', countryCode: 'US', lat: 41.8781, lon: -87.6298, region: 'North America', utcOffset: -6 },
  { id: 'dallas-tx', name: 'Dallas', state: 'TX', country: 'United States', countryCode: 'US', lat: 32.7767, lon: -96.7970, region: 'North America', utcOffset: -6 },
  { id: 'houston-tx', name: 'Houston', state: 'TX', country: 'United States', countryCode: 'US', lat: 29.7604, lon: -95.3698, region: 'North America', utcOffset: -6 },
  { id: 'atlanta-ga', name: 'Atlanta', state: 'GA', country: 'United States', countryCode: 'US', lat: 33.7490, lon: -84.3880, region: 'North America', utcOffset: -5 },
  { id: 'san-francisco-ca', name: 'San Francisco', state: 'CA', country: 'United States', countryCode: 'US', lat: 37.7749, lon: -122.4194, region: 'North America', utcOffset: -8 },
  { id: 'boston-ma', name: 'Boston', state: 'MA', country: 'United States', countryCode: 'US', lat: 42.3601, lon: -71.0589, region: 'North America', utcOffset: -5 },
  { id: 'washington-dc', name: 'Washington DC', state: 'DC', country: 'United States', countryCode: 'US', lat: 38.9072, lon: -77.0369, region: 'North America', utcOffset: -5 },
  { id: 'las-vegas-nv', name: 'Las Vegas', state: 'NV', country: 'United States', countryCode: 'US', lat: 36.1699, lon: -115.1398, region: 'North America', utcOffset: -8 },
  { id: 'seattle-wa', name: 'Seattle', state: 'WA', country: 'United States', countryCode: 'US', lat: 47.6062, lon: -122.3321, region: 'North America', utcOffset: -8 },
  { id: 'denver-co', name: 'Denver', state: 'CO', country: 'United States', countryCode: 'US', lat: 39.7392, lon: -104.9903, region: 'North America', utcOffset: -7 },
  { id: 'phoenix-az', name: 'Phoenix', state: 'AZ', country: 'United States', countryCode: 'US', lat: 33.4484, lon: -112.0740, region: 'North America', utcOffset: -7 },
  { id: 'charlotte-nc', name: 'Charlotte', state: 'NC', country: 'United States', countryCode: 'US', lat: 35.2271, lon: -80.8431, region: 'North America', utcOffset: -5 },
  { id: 'minneapolis-mn', name: 'Minneapolis', state: 'MN', country: 'United States', countryCode: 'US', lat: 44.9778, lon: -93.2650, region: 'North America', utcOffset: -6 },
  { id: 'detroit-mi', name: 'Detroit', state: 'MI', country: 'United States', countryCode: 'US', lat: 42.3314, lon: -83.0458, region: 'North America', utcOffset: -5 },
  { id: 'san-diego-ca', name: 'San Diego', state: 'CA', country: 'United States', countryCode: 'US', lat: 32.7157, lon: -117.1611, region: 'North America', utcOffset: -8 },
  { id: 'tampa-fl', name: 'Tampa', state: 'FL', country: 'United States', countryCode: 'US', lat: 27.9506, lon: -82.4572, region: 'North America', utcOffset: -5 },
  { id: 'orlando-fl', name: 'Orlando', state: 'FL', country: 'United States', countryCode: 'US', lat: 28.5383, lon: -81.3792, region: 'North America', utcOffset: -5 },
  { id: 'new-orleans-la', name: 'New Orleans', state: 'LA', country: 'United States', countryCode: 'US', lat: 29.9511, lon: -90.0715, region: 'North America', utcOffset: -6 },
  { id: 'kansas-city-mo', name: 'Kansas City', state: 'MO', country: 'United States', countryCode: 'US', lat: 39.0997, lon: -94.5786, region: 'North America', utcOffset: -6 },
  { id: 'salt-lake-city-ut', name: 'Salt Lake City', state: 'UT', country: 'United States', countryCode: 'US', lat: 40.7608, lon: -111.8910, region: 'North America', utcOffset: -7 },
  { id: 'palm-beach-fl', name: 'Palm Beach', state: 'FL', country: 'United States', countryCode: 'US', lat: 26.7153, lon: -80.0534, region: 'North America', utcOffset: -5 },
  { id: 'aspen-co', name: 'Aspen', state: 'CO', country: 'United States', countryCode: 'US', lat: 39.1911, lon: -106.8175, region: 'North America', utcOffset: -7 },
  { id: 'jackson-hole-wy', name: 'Jackson Hole', state: 'WY', country: 'United States', countryCode: 'US', lat: 43.4799, lon: -110.7624, region: 'North America', utcOffset: -7 },
  { id: 'nantucket-ma', name: 'Nantucket', state: 'MA', country: 'United States', countryCode: 'US', lat: 41.2835, lon: -70.0995, region: 'North America', utcOffset: -5 },
  { id: 'teterboro-nj', name: 'Teterboro / New York Metro', state: 'NJ', country: 'United States', countryCode: 'US', lat: 40.8501, lon: -74.0608, region: 'North America', utcOffset: -5 },
  { id: 'van-nuys-ca', name: 'Van Nuys / Los Angeles Metro', state: 'CA', country: 'United States', countryCode: 'US', lat: 34.2097, lon: -118.4897, region: 'North America', utcOffset: -8 },

  // ─── Canada ───────────────────────────────────────────────────────────────
  { id: 'toronto-on', name: 'Toronto', state: 'ON', country: 'Canada', countryCode: 'CA', lat: 43.6532, lon: -79.3832, region: 'North America', utcOffset: -5 },
  { id: 'vancouver-bc', name: 'Vancouver', state: 'BC', country: 'Canada', countryCode: 'CA', lat: 49.2827, lon: -123.1207, region: 'North America', utcOffset: -8 },
  { id: 'anchorage-ak', name: 'Anchorage', state: 'AK', country: 'United States', countryCode: 'US', lat: 61.2181, lon: -149.9003, region: 'North America', utcOffset: -9 },
  { id: 'montreal-qc', name: 'Montreal', state: 'QC', country: 'Canada', countryCode: 'CA', lat: 45.5017, lon: -73.5673, region: 'North America', utcOffset: -5 },
  { id: 'calgary-ab', name: 'Calgary', state: 'AB', country: 'Canada', countryCode: 'CA', lat: 51.0447, lon: -114.0719, region: 'North America', utcOffset: -7 },

  // ─── Mexico & Caribbean ───────────────────────────────────────────────────
  { id: 'mexico-city', name: 'Mexico City', country: 'Mexico', countryCode: 'MX', lat: 19.4326, lon: -99.1332, region: 'Latin America', utcOffset: -6 },
  { id: 'cabo-san-lucas', name: 'Cabo San Lucas', country: 'Mexico', countryCode: 'MX', lat: 22.8905, lon: -109.9167, region: 'Latin America', utcOffset: -7 },
  { id: 'cancun', name: 'Cancún', country: 'Mexico', countryCode: 'MX', lat: 21.1619, lon: -86.8515, region: 'Latin America', utcOffset: -6 },
  { id: 'nassau-bahamas', name: 'Nassau', country: 'Bahamas', countryCode: 'BS', lat: 25.0480, lon: -77.3563, region: 'Latin America', utcOffset: -5 },
  { id: 'st-barts', name: 'St. Barthélemy', country: 'France', countryCode: 'FR', lat: 17.9000, lon: -62.8333, region: 'Latin America', utcOffset: -4 },
  { id: 'turks-caicos', name: 'Turks & Caicos', country: 'UK', countryCode: 'TC', lat: 21.6940, lon: -71.7979, region: 'Latin America', utcOffset: -5 },

  // ─── South America ────────────────────────────────────────────────────────
  { id: 'sao-paulo', name: 'São Paulo', country: 'Brazil', countryCode: 'BR', lat: -23.5505, lon: -46.6333, region: 'Latin America', utcOffset: -3 },
  { id: 'rio-de-janeiro', name: 'Rio de Janeiro', country: 'Brazil', countryCode: 'BR', lat: -22.9068, lon: -43.1729, region: 'Latin America', utcOffset: -3 },
  { id: 'buenos-aires', name: 'Buenos Aires', country: 'Argentina', countryCode: 'AR', lat: -34.6037, lon: -58.3816, region: 'Latin America', utcOffset: -3 },
  { id: 'bogota', name: 'Bogotá', country: 'Colombia', countryCode: 'CO', lat: 4.7110, lon: -74.0721, region: 'Latin America', utcOffset: -5 },

  // ─── Europe ───────────────────────────────────────────────────────────────
  { id: 'london', name: 'London', country: 'United Kingdom', countryCode: 'GB', lat: 51.5074, lon: -0.1278, region: 'Europe', utcOffset: 0 },
  { id: 'paris', name: 'Paris', country: 'France', countryCode: 'FR', lat: 48.8566, lon: 2.3522, region: 'Europe', utcOffset: 1 },
  { id: 'geneva', name: 'Geneva', country: 'Switzerland', countryCode: 'CH', lat: 46.2044, lon: 6.1432, region: 'Europe', utcOffset: 1 },
  { id: 'zurich', name: 'Zurich', country: 'Switzerland', countryCode: 'CH', lat: 47.3769, lon: 8.5417, region: 'Europe', utcOffset: 1 },
  { id: 'frankfurt', name: 'Frankfurt', country: 'Germany', countryCode: 'DE', lat: 50.1109, lon: 8.6821, region: 'Europe', utcOffset: 1 },
  { id: 'munich', name: 'Munich', country: 'Germany', countryCode: 'DE', lat: 48.1351, lon: 11.5820, region: 'Europe', utcOffset: 1 },
  { id: 'amsterdam', name: 'Amsterdam', country: 'Netherlands', countryCode: 'NL', lat: 52.3676, lon: 4.9041, region: 'Europe', utcOffset: 1 },
  { id: 'madrid', name: 'Madrid', country: 'Spain', countryCode: 'ES', lat: 40.4168, lon: -3.7038, region: 'Europe', utcOffset: 1 },
  { id: 'barcelona', name: 'Barcelona', country: 'Spain', countryCode: 'ES', lat: 41.3851, lon: 2.1734, region: 'Europe', utcOffset: 1 },
  { id: 'milan', name: 'Milan', country: 'Italy', countryCode: 'IT', lat: 45.4654, lon: 9.1859, region: 'Europe', utcOffset: 1 },
  { id: 'rome', name: 'Rome', country: 'Italy', countryCode: 'IT', lat: 41.9028, lon: 12.4964, region: 'Europe', utcOffset: 1 },
  { id: 'monaco', name: 'Monaco', country: 'Monaco', countryCode: 'MC', lat: 43.7384, lon: 7.4246, region: 'Europe', utcOffset: 1 },
  { id: 'nice', name: 'Nice', country: 'France', countryCode: 'FR', lat: 43.7102, lon: 7.2620, region: 'Europe', utcOffset: 1 },
  { id: 'ibiza', name: 'Ibiza', country: 'Spain', countryCode: 'ES', lat: 38.9067, lon: 1.4206, region: 'Europe', utcOffset: 1 },
  { id: 'mykonos', name: 'Mykonos', country: 'Greece', countryCode: 'GR', lat: 37.4467, lon: 25.3289, region: 'Europe', utcOffset: 2 },
  { id: 'athens', name: 'Athens', country: 'Greece', countryCode: 'GR', lat: 37.9838, lon: 23.7275, region: 'Europe', utcOffset: 2 },
  { id: 'istanbul', name: 'Istanbul', country: 'Turkey', countryCode: 'TR', lat: 41.0082, lon: 28.9784, region: 'Europe', utcOffset: 3 },
  { id: 'moscow', name: 'Moscow', country: 'Russia', countryCode: 'RU', lat: 55.7558, lon: 37.6173, region: 'Europe', utcOffset: 3 },
  { id: 'stockholm', name: 'Stockholm', country: 'Sweden', countryCode: 'SE', lat: 59.3293, lon: 18.0686, region: 'Europe', utcOffset: 1 },
  { id: 'oslo', name: 'Oslo', country: 'Norway', countryCode: 'NO', lat: 59.9139, lon: 10.7522, region: 'Europe', utcOffset: 1 },
  { id: 'copenhagen', name: 'Copenhagen', country: 'Denmark', countryCode: 'DK', lat: 55.6761, lon: 12.5683, region: 'Europe', utcOffset: 1 },
  { id: 'vienna', name: 'Vienna', country: 'Austria', countryCode: 'AT', lat: 48.2082, lon: 16.3738, region: 'Europe', utcOffset: 1 },
  { id: 'lisbon', name: 'Lisbon', country: 'Portugal', countryCode: 'PT', lat: 38.7223, lon: -9.1393, region: 'Europe', utcOffset: 0 },
  { id: 'dublin', name: 'Dublin', country: 'Ireland', countryCode: 'IE', lat: 53.3498, lon: -6.2603, region: 'Europe', utcOffset: 0 },

  // ─── Middle East ──────────────────────────────────────────────────────────
  { id: 'dubai', name: 'Dubai', country: 'UAE', countryCode: 'AE', lat: 25.2048, lon: 55.2708, region: 'Middle East', utcOffset: 4 },
  { id: 'abu-dhabi', name: 'Abu Dhabi', country: 'UAE', countryCode: 'AE', lat: 24.4539, lon: 54.3773, region: 'Middle East', utcOffset: 4 },
  { id: 'riyadh', name: 'Riyadh', country: 'Saudi Arabia', countryCode: 'SA', lat: 24.7136, lon: 46.6753, region: 'Middle East', utcOffset: 3 },
  { id: 'doha', name: 'Doha', country: 'Qatar', countryCode: 'QA', lat: 25.2854, lon: 51.5310, region: 'Middle East', utcOffset: 3 },
  { id: 'tel-aviv', name: 'Tel Aviv', country: 'Israel', countryCode: 'IL', lat: 32.0853, lon: 34.7818, region: 'Middle East', utcOffset: 2 },

  // ─── Asia Pacific ─────────────────────────────────────────────────────────
  { id: 'hong-kong', name: 'Hong Kong', country: 'China', countryCode: 'HK', lat: 22.3193, lon: 114.1694, region: 'Asia Pacific', utcOffset: 8 },
  { id: 'singapore', name: 'Singapore', country: 'Singapore', countryCode: 'SG', lat: 1.3521, lon: 103.8198, region: 'Asia Pacific', utcOffset: 8 },
  { id: 'tokyo', name: 'Tokyo', country: 'Japan', countryCode: 'JP', lat: 35.6762, lon: 139.6503, region: 'Asia Pacific', utcOffset: 9 },
  { id: 'sydney', name: 'Sydney', country: 'Australia', countryCode: 'AU', lat: -33.8688, lon: 151.2093, region: 'Asia Pacific', utcOffset: 11 },
  { id: 'beijing', name: 'Beijing', country: 'China', countryCode: 'CN', lat: 39.9042, lon: 116.4074, region: 'Asia Pacific', utcOffset: 8 },
  { id: 'shanghai', name: 'Shanghai', country: 'China', countryCode: 'CN', lat: 31.2304, lon: 121.4737, region: 'Asia Pacific', utcOffset: 8 },
  { id: 'seoul', name: 'Seoul', country: 'South Korea', countryCode: 'KR', lat: 37.5665, lon: 126.9780, region: 'Asia Pacific', utcOffset: 9 },
  { id: 'mumbai', name: 'Mumbai', country: 'India', countryCode: 'IN', lat: 19.0760, lon: 72.8777, region: 'Asia Pacific', utcOffset: 5.5 },
  { id: 'new-delhi', name: 'New Delhi', country: 'India', countryCode: 'IN', lat: 28.6139, lon: 77.2090, region: 'Asia Pacific', utcOffset: 5.5 },
  { id: 'bali', name: 'Bali', country: 'Indonesia', countryCode: 'ID', lat: -8.3405, lon: 115.0920, region: 'Asia Pacific', utcOffset: 8 },
  { id: 'phuket', name: 'Phuket', country: 'Thailand', countryCode: 'TH', lat: 7.8804, lon: 98.3923, region: 'Asia Pacific', utcOffset: 7 },
  { id: 'maldives', name: 'Maldives', country: 'Maldives', countryCode: 'MV', lat: 3.2028, lon: 73.2207, region: 'Asia Pacific', utcOffset: 5 },

  // ─── Africa ───────────────────────────────────────────────────────────────
  { id: 'johannesburg', name: 'Johannesburg', country: 'South Africa', countryCode: 'ZA', lat: -26.2041, lon: 28.0473, region: 'Africa', utcOffset: 2 },
  { id: 'cape-town', name: 'Cape Town', country: 'South Africa', countryCode: 'ZA', lat: -33.9249, lon: 18.4241, region: 'Africa', utcOffset: 2 },
  { id: 'nairobi', name: 'Nairobi', country: 'Kenya', countryCode: 'KE', lat: -1.2921, lon: 36.8219, region: 'Africa', utcOffset: 3 },
  { id: 'marrakech', name: 'Marrakech', country: 'Morocco', countryCode: 'MA', lat: 31.6295, lon: -7.9811, region: 'Africa', utcOffset: 1 },
  { id: 'lagos', name: 'Lagos', country: 'Nigeria', countryCode: 'NG', lat: 6.5244, lon: 3.3792, region: 'Africa', utcOffset: 1 },
];

/**
 * Haversine great-circle distance in nautical miles.
 * Uses WGS84 mean Earth radius of 3,440.065 NM.
 */
export function haversineNm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 3440.065;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Search cities by name, state or country (case-insensitive) */
export function searchCities(query: string, limit = 10): City[] {
  if (!query || query.trim().length < 2) return [];
  const q = query.toLowerCase().trim();
  return CITIES.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      (c.state?.toLowerCase().includes(q)) ||
      c.country.toLowerCase().includes(q)
  ).slice(0, limit);
}

/** Format a city for display */
export function formatCity(city: City): string {
  return city.state ? `${city.name}, ${city.state}` : `${city.name}, ${city.country}`;
}

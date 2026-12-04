/**
 * Tests for city-database.ts
 * Covers: haversine distance, city search, edge cases
 *
 * NOTE: CITIES uses city-center coordinates, not airport coordinates.
 * Distance ranges are calibrated to city-center to city-center measurements.
 */
import { describe, it, expect } from 'vitest';
import { haversineNm, searchCities, CITIES, formatCity } from '../city-database';

// Nashville city center: 36.1627°N, 86.7816°W
const NASHVILLE = { lat: 36.1627, lon: -86.7816 };
// Miami city center: 25.7617°N, 80.1918°W
const MIAMI = { lat: 25.7617, lon: -80.1918 };
// New York city center: 40.7128°N, 74.006°W
const NEW_YORK = { lat: 40.7128, lon: -74.006 };
// Los Angeles city center: 34.0522°N, 118.2437°W
const LOS_ANGELES = { lat: 34.0522, lon: -118.2437 };
// London city center: 51.5074°N, 0.1278°W
const LONDON = { lat: 51.5074, lon: -0.1278 };
// Cabo San Lucas: 22.8905°N, 109.9167°W
const CABO = { lat: 22.8905, lon: -109.9167 };

// ─── Haversine distance ────────────────────────────────────────────────────────

describe('haversineNm', () => {
  it('returns 0 for identical origin and destination', () => {
    const dist = haversineNm(NASHVILLE.lat, NASHVILLE.lon, NASHVILLE.lat, NASHVILLE.lon);
    expect(dist).toBe(0);
  });

  it('calculates Nashville → Miami within expected range (city-center coords)', () => {
    // City-center to city-center: ~640–720 nm
    const dist = haversineNm(NASHVILLE.lat, NASHVILLE.lon, MIAMI.lat, MIAMI.lon);
    expect(dist).toBeGreaterThan(600);
    expect(dist).toBeLessThan(780);
  });

  it('calculates Nashville → New York within expected range (city-center coords)', () => {
    // City-center to city-center: ~600–700 nm
    const dist = haversineNm(NASHVILLE.lat, NASHVILLE.lon, NEW_YORK.lat, NEW_YORK.lon);
    expect(dist).toBeGreaterThan(580);
    expect(dist).toBeLessThan(750);
  });

  it('calculates Nashville → Los Angeles within expected range (city-center coords)', () => {
    // City-center to city-center: ~1450–1650 nm
    const dist = haversineNm(NASHVILLE.lat, NASHVILLE.lon, LOS_ANGELES.lat, LOS_ANGELES.lon);
    expect(dist).toBeGreaterThan(1400);
    expect(dist).toBeLessThan(1700);
  });

  it('calculates Nashville → London within expected range (city-center coords)', () => {
    // City-center to city-center: ~3500–3800 nm
    const dist = haversineNm(NASHVILLE.lat, NASHVILLE.lon, LONDON.lat, LONDON.lon);
    expect(dist).toBeGreaterThan(3400);
    expect(dist).toBeLessThan(3900);
  });

  it('calculates Nashville → Cabo San Lucas within expected range (city-center coords)', () => {
    // City-center to city-center: ~1350–1550 nm
    const dist = haversineNm(NASHVILLE.lat, NASHVILLE.lon, CABO.lat, CABO.lon);
    expect(dist).toBeGreaterThan(1300);
    expect(dist).toBeLessThan(1650);
  });

  it('is symmetric — A→B equals B→A', () => {
    const ab = haversineNm(NASHVILLE.lat, NASHVILLE.lon, MIAMI.lat, MIAMI.lon);
    const ba = haversineNm(MIAMI.lat, MIAMI.lon, NASHVILLE.lat, NASHVILLE.lon);
    expect(Math.abs(ab - ba)).toBeLessThan(0.001);
  });

  it('handles international route: New York → London', () => {
    // City-center to city-center: ~2900–3200 nm
    const dist = haversineNm(NEW_YORK.lat, NEW_YORK.lon, LONDON.lat, LONDON.lon);
    expect(dist).toBeGreaterThan(2800);
    expect(dist).toBeLessThan(3300);
  });

  it('handles antipodal points (max distance ~10800 nm)', () => {
    const dist = haversineNm(0, 0, 0, 180);
    expect(dist).toBeGreaterThan(10000);
    expect(dist).toBeLessThan(11000);
  });

  it('handles negative coordinates (southern hemisphere)', () => {
    // Sydney: 33.8688°S, 151.2093°E  |  Buenos Aires: 34.6037°S, 58.3816°W
    const dist = haversineNm(-33.8688, 151.2093, -34.6037, -58.3816);
    expect(dist).toBeGreaterThan(6000);
    expect(dist).toBeLessThan(7500);
  });

  it('longer route produces larger distance', () => {
    const nashvilleToMiami = haversineNm(NASHVILLE.lat, NASHVILLE.lon, MIAMI.lat, MIAMI.lon);
    const nashvilleToLondon = haversineNm(NASHVILLE.lat, NASHVILLE.lon, LONDON.lat, LONDON.lon);
    expect(nashvilleToLondon).toBeGreaterThan(nashvilleToMiami);
  });
});

// ─── City search ───────────────────────────────────────────────────────────────

describe('searchCities', () => {
  it('finds Nashville by name', () => {
    const results = searchCities('Nashville');
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].name).toBe('Nashville');
  });

  it('finds Miami by name', () => {
    const results = searchCities('Miami');
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].name).toBe('Miami');
  });

  it('finds London by name', () => {
    const results = searchCities('London');
    expect(results.length).toBeGreaterThan(0);
    expect(results.some(c => c.name === 'London')).toBe(true);
  });

  it('returns empty array for nonsense query', () => {
    const results = searchCities('XYZXYZXYZ_NOTACITY');
    expect(results).toHaveLength(0);
  });

  it('returns empty array for single-character query (minimum 2 chars)', () => {
    const results = searchCities('N');
    expect(results).toHaveLength(0);
  });

  it('is case-insensitive', () => {
    const upper = searchCities('LONDON');
    const lower = searchCities('london');
    expect(upper.length).toBeGreaterThan(0);
    expect(lower.length).toBeGreaterThan(0);
    expect(upper[0].name).toBe(lower[0].name);
  });

  it('returns results for partial match', () => {
    const results = searchCities('New');
    expect(results.length).toBeGreaterThan(0);
  });

  it('respects the limit parameter', () => {
    const results = searchCities('a', 3);
    expect(results.length).toBeLessThanOrEqual(3);
  });

  it('finds cities by country name', () => {
    const results = searchCities('France');
    expect(results.length).toBeGreaterThan(0);
    expect(results.some(c => c.country === 'France')).toBe(true);
  });
});

// ─── CITIES database ──────────────────────────────────────────────────────────

describe('CITIES database', () => {
  it('contains at least 80 cities', () => {
    expect(CITIES.length).toBeGreaterThanOrEqual(80);
  });

  it('every city has required fields', () => {
    for (const city of CITIES) {
      expect(city.id, `${city.name} missing id`).toBeTruthy();
      expect(city.name, `${city.name} missing name`).toBeTruthy();
      expect(typeof city.lat, `${city.name} lat not number`).toBe('number');
      expect(typeof city.lon, `${city.name} lon not number`).toBe('number');
      expect(city.country, `${city.name} missing country`).toBeTruthy();
      expect(city.countryCode, `${city.name} missing countryCode`).toBeTruthy();
      expect(city.region, `${city.name} missing region`).toBeTruthy();
    }
  });

  it('all latitudes are in valid range [-90, 90]', () => {
    for (const city of CITIES) {
      expect(city.lat).toBeGreaterThanOrEqual(-90);
      expect(city.lat).toBeLessThanOrEqual(90);
    }
  });

  it('all longitudes are in valid range [-180, 180]', () => {
    for (const city of CITIES) {
      expect(city.lon).toBeGreaterThanOrEqual(-180);
      expect(city.lon).toBeLessThanOrEqual(180);
    }
  });

  it('all country codes are 2 uppercase letters', () => {
    for (const city of CITIES) {
      expect(city.countryCode).toMatch(/^[A-Z]{2}$/);
    }
  });

  it('contains Nashville', () => {
    expect(CITIES.some(c => c.name === 'Nashville')).toBe(true);
  });

  it('contains London', () => {
    expect(CITIES.some(c => c.name === 'London')).toBe(true);
  });

  it('contains Miami', () => {
    expect(CITIES.some(c => c.name === 'Miami')).toBe(true);
  });

  it('contains Los Angeles', () => {
    expect(CITIES.some(c => c.name === 'Los Angeles')).toBe(true);
  });

  it('Nashville has correct approximate coordinates', () => {
    const nashville = CITIES.find(c => c.name === 'Nashville');
    expect(nashville).toBeDefined();
    if (nashville) {
      expect(nashville.lat).toBeCloseTo(36.16, 0);
      expect(nashville.lon).toBeCloseTo(-86.78, 0);
    }
  });

  it('all ids are unique', () => {
    const ids = CITIES.map(c => c.id);
    const unique = new Set(ids);
    expect(unique.size).toBe(ids.length);
  });
});

// ─── formatCity ───────────────────────────────────────────────────────────────

describe('formatCity', () => {
  it('returns a non-empty string for a valid city', () => {
    const nashville = CITIES.find(c => c.name === 'Nashville');
    if (nashville) {
      const formatted = formatCity(nashville);
      expect(typeof formatted).toBe('string');
      expect(formatted.length).toBeGreaterThan(0);
      expect(formatted).toContain('Nashville');
    }
  });

  it('includes state for US cities', () => {
    const nashville = CITIES.find(c => c.name === 'Nashville');
    if (nashville?.state) {
      const formatted = formatCity(nashville);
      expect(formatted).toContain(nashville.state);
    }
  });

  it('includes country for non-US cities without state', () => {
    const london = CITIES.find(c => c.name === 'London');
    if (london && !london.state) {
      const formatted = formatCity(london);
      expect(formatted).toContain(london.country);
    }
  });
});

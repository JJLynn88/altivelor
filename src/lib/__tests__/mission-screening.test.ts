import { expect, it } from 'vitest';
import { haversineNm } from '../city-database';
import { screeningRange, searchMissionLocations, seatsCoverRoute } from '../mission-screening';

it('finds distinct airports and computes a known transatlantic distance', () => {
  const jfk = searchMissionLocations('KJFK')[0];
  const heathrow = searchMissionLocations('EGLL')[0];
  expect(jfk.id).toBe('KJFK');
  expect(heathrow.id).toBe('EGLL');
  const distance = haversineNm(jfk.lat, jfk.lon, heathrow.lat, heathrow.lon);
  expect(distance).toBeGreaterThan(2980);
  expect(distance).toBeLessThan(3010);
  expect(new Set(searchMissionLocations('Chicago').map(location => location.id)).size).toBe(searchMissionLocations('Chicago').length);
});

it('calculates an unrounded screening boundary and rejects invalid margins', () => {
  expect(screeningRange(1000, 10)).toBe(1100);
  expect(screeningRange(31, 5)).toBeCloseTo(32.55);
  expect(screeningRange(31, 0)).toBe(31);
  expect(() => screeningRange(31, -1)).toThrow();
  expect(() => screeningRange(NaN, 10)).toThrow();
});

it('treats the profile passenger requirement as a seat floor for every route', () => {
  // A 7-seat jet serves a 2-passenger route, but not once the profile asks for 16 seats.
  expect(seatsCoverRoute(7, 2, 2)).toBe(true);
  expect(seatsCoverRoute(7, 2, 16)).toBe(false);
  // A route that is larger than the profile floor still counts.
  expect(seatsCoverRoute(10, 12, 4)).toBe(false);
  expect(seatsCoverRoute(14, 12, 4)).toBe(true);
});

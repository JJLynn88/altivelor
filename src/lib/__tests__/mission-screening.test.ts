import { expect, it } from 'vitest';
import { haversineNm } from '../city-database';
import { screeningRange, searchMissionLocations } from '../mission-screening';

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

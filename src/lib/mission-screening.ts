import airports from './mission-airports.json';
import { type City, searchCities } from './city-database';

export const AIRPORT_COORDINATE_SOURCE = 'https://github.com/davidmegginson/ourairports-data/blob/19a16f152d818cf3a7762f34d49106df89d1e629/airports.csv';
export const DEFAULT_SCREENING_MARGIN_PCT = 10;
export function screeningRange(distanceNm: number, marginPct: number) {
  if (!Number.isFinite(distanceNm) || distanceNm < 0) throw new RangeError('Distance must be nonnegative and finite.');
  if (!Number.isFinite(marginPct) || marginPct < 0 || marginPct > 50) throw new RangeError('Margin must be between 0 and 50 percent.');
  return distanceNm * (1 + marginPct / 100);
}

/**
 * Whether an aircraft can seat a route. The profile-level "maximum passengers" is a seat floor
 * for every route, so raising it after destinations were added still changes the ranking.
 */
export function seatsCoverRoute(aircraftMaxSeats: number, routePassengers: number, requiredPassengers: number) {
  return aircraftMaxSeats >= Math.max(routePassengers, requiredPassengers);
}

export function searchMissionLocations(query: string, limit = 8): City[] {
  const text = query.trim().toLowerCase();
  if (text.length < 2) return [];
  const matched = airports.filter(airport =>
    [airport.icao, airport.iata, airport.city, airport.name].some(value => value.toLowerCase().includes(text)));
  return [
    ...searchCities(query, Math.max(1, Math.floor(limit / 2))),
    ...matched.map(airport => ({
      id: airport.icao,
      name: `${airport.icao} · ${airport.name}`,
      country: airport.countryCode,
      countryCode: airport.countryCode,
      lat: airport.lat,
      lon: airport.lon,
      airportElevationFt: airport.elevationFt,
    })),
  ].slice(0, limit);
}

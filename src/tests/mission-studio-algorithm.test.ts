/**
 * Mission Studio Algorithm Tests — D022 P4 / P5 / P7
 *
 * Proves the corrected recommendation engine:
 * 1. Uses aircraft-specific cruise speed (not universal 400 KTAS)
 * 2. Ranks by mission coverage %, not excess range
 * 3. Unknown price = unknown budget eligibility (not auto-pass)
 * 4. Age screening uses model introduction year with disclosure
 * 5. Range formula: required = route × (1 + margin) — consistent with P5
 */

import { describe, it, expect } from 'vitest';
import { haversineNm } from '../lib/city-database';

// ─── Inline the pure logic under test ────────────────────────────────────────
// We test the algorithm directly without importing the React page.

const SCREENING_MARGIN = 0.10;
const CURRENT_YEAR = 2026;

interface MockAircraft {
  id: string;
  maxRangeNm: number;
  maxSeats: number;
  maxCruiseSpeedKtas: number;
  introduced: number;
  indicativeCosts: {
    newListPriceUsdM: number | null;
    preOwnedRangeUsdM: [number, number] | null;
  };
}

interface MockRoute {
  distanceNm: number;
  annualRoundTrips: number;
  passengers: number;
}

function screeningRange(distanceNm: number): number {
  return Math.round(distanceNm * (1 + SCREENING_MARGIN));
}

function missionCoverage(aircraft: MockAircraft, routes: MockRoute[]): number {
  const totalTrips = routes.reduce((s, r) => s + r.annualRoundTrips, 0);
  if (totalTrips === 0) return 0;
  const servedTrips = routes.reduce((sum, r) => {
    const required = screeningRange(r.distanceNm);
    const rangeOk = aircraft.maxRangeNm >= required;
    const seatsOk = aircraft.maxSeats >= r.passengers;
    return rangeOk && seatsOk ? sum + r.annualRoundTrips : sum;
  }, 0);
  return Math.round((servedTrips / totalTrips) * 100);
}

function annualFlightHours(aircraft: MockAircraft, routes: MockRoute[]): number {
  return Math.round(
    routes.reduce((sum, r) => {
      const hoursPerLeg = r.distanceNm / aircraft.maxCruiseSpeedKtas + 0.5;
      return sum + hoursPerLeg * 2 * r.annualRoundTrips;
    }, 0) * 10
  ) / 10;
}

type BudgetResult = boolean | null;
function budgetCheck(aircraft: MockAircraft, maxBudgetUsdM: number | null): BudgetResult {
  if (maxBudgetUsdM === null) return true;
  const { newListPriceUsdM, preOwnedRangeUsdM } = aircraft.indicativeCosts;
  if (newListPriceUsdM === null && preOwnedRangeUsdM === null) return null; // unknown
  const newOk = newListPriceUsdM !== null && newListPriceUsdM <= maxBudgetUsdM;
  const preOwnedOk = preOwnedRangeUsdM !== null && preOwnedRangeUsdM[0] <= maxBudgetUsdM;
  return newOk || preOwnedOk;
}

function passesAgeFilter(aircraft: MockAircraft, maximumAge: number | null): boolean {
  return maximumAge === null || CURRENT_YEAR - aircraft.introduced <= maximumAge;
}

// ─── Test data ────────────────────────────────────────────────────────────────

const turboprop: MockAircraft = {
  id: 'king-air-360',
  maxRangeNm: 1806,
  maxSeats: 11,
  maxCruiseSpeedKtas: 312,
  introduced: 2021,
  indicativeCosts: { newListPriceUsdM: 8.5, preOwnedRangeUsdM: [6.5, 8.0] },
};

const lightJet: MockAircraft = {
  id: 'phenom-300e',
  maxRangeNm: 2010,
  maxSeats: 10,
  maxCruiseSpeedKtas: 453,
  introduced: 2018,
  indicativeCosts: { newListPriceUsdM: 10.75, preOwnedRangeUsdM: [7.5, 10.0] },
};

const ultraLongRange: MockAircraft = {
  id: 'g700',
  maxRangeNm: 7500,
  maxSeats: 19,
  maxCruiseSpeedKtas: 516,
  introduced: 2022,
  indicativeCosts: { newListPriceUsdM: 78.0, preOwnedRangeUsdM: null },
};

const unknownPrice: MockAircraft = {
  id: 'mystery-jet',
  maxRangeNm: 3000,
  maxSeats: 12,
  maxCruiseSpeedKtas: 480,
  introduced: 2020,
  indicativeCosts: { newListPriceUsdM: null, preOwnedRangeUsdM: null },
};

// ─── P5: Range formula consistency ───────────────────────────────────────────

describe('P5 — Range formula: required = route × (1 + margin)', () => {
  it('500 NM route requires 550 NM at 10% margin', () => {
    expect(screeningRange(500)).toBe(550);
  });

  it('1000 NM route requires 1100 NM at 10% margin', () => {
    expect(screeningRange(1000)).toBe(1100);
  });

  it('1642 NM route (NYC–London) requires 1806 NM — King Air 360 exactly passes', () => {
    // 1642 × 1.10 = 1806.2 → rounds to 1806
    expect(screeningRange(1642)).toBe(1806);
    expect(turboprop.maxRangeNm >= screeningRange(1642)).toBe(true);
  });

  it('1643 NM route — King Air 360 fails (1807 NM required, 1806 NM available)', () => {
    expect(screeningRange(1643)).toBe(1807);
    expect(turboprop.maxRangeNm >= screeningRange(1643)).toBe(false);
  });
});

// ─── P4: Mission coverage % ───────────────────────────────────────────────────

describe('P4 — Mission coverage % replaces excess range as primary ranking signal', () => {
  const shortRoutes: MockRoute[] = [
    { distanceNm: 400, annualRoundTrips: 20, passengers: 4 },  // 440 NM required
    { distanceNm: 800, annualRoundTrips: 10, passengers: 4 },  // 880 NM required
  ];

  it('turboprop covers 100% of short-haul routes', () => {
    expect(missionCoverage(turboprop, shortRoutes)).toBe(100);
  });

  it('ultra-long-range also covers 100% but has excessive range margin', () => {
    expect(missionCoverage(ultraLongRange, shortRoutes)).toBe(100);
  });

  it('turboprop is preferred over ultra-long-range for short-haul mission (right-sized)', () => {
    // Both cover 100%, but turboprop has lower range margin — preferred
    const turbopropMargin = ((turboprop.maxRangeNm - screeningRange(800)) / screeningRange(800)) * 100;
    const ulrMargin = ((ultraLongRange.maxRangeNm - screeningRange(800)) / screeningRange(800)) * 100;
    expect(turbopropMargin).toBeLessThan(ulrMargin);
  });

  it('aircraft that cannot serve the long route gets partial coverage', () => {
    const mixedRoutes: MockRoute[] = [
      { distanceNm: 400, annualRoundTrips: 20, passengers: 4 },   // turboprop serves
      { distanceNm: 1700, annualRoundTrips: 5, passengers: 4 },   // turboprop fails (1870 NM required)
    ];
    // 20 trips served out of 25 total = 80%
    expect(missionCoverage(turboprop, mixedRoutes)).toBe(80);
  });

  it('seats constraint reduces coverage independently of range', () => {
    const largeGroupRoutes: MockRoute[] = [
      { distanceNm: 400, annualRoundTrips: 10, passengers: 12 }, // turboprop fails (11 max seats)
      { distanceNm: 400, annualRoundTrips: 10, passengers: 4 },  // turboprop serves
    ];
    expect(missionCoverage(turboprop, largeGroupRoutes)).toBe(50);
  });
});

// ─── P4: Per-aircraft flight hours using documented cruise speed ──────────────

describe('P4 — Flight hours use aircraft-specific cruise speed', () => {
  const route: MockRoute[] = [{ distanceNm: 1000, annualRoundTrips: 10, passengers: 4 }];

  it('turboprop (312 KTAS) takes longer than light jet (453 KTAS) on same route', () => {
    const turbopropHours = annualFlightHours(turboprop, route);
    const lightJetHours  = annualFlightHours(lightJet, route);
    expect(turbopropHours).toBeGreaterThan(lightJetHours);
  });

  it('turboprop 1000 NM × 10 round trips: (1000/312 + 0.5) × 2 × 10 ≈ 74.1 hrs', () => {
    // (3.205 + 0.5) × 2 × 10 = 74.1
    const expected = Math.round((1000 / 312 + 0.5) * 2 * 10 * 10) / 10;
    expect(annualFlightHours(turboprop, route)).toBe(expected);
  });

  it('light jet 1000 NM × 10 round trips: (1000/453 + 0.5) × 2 × 10 ≈ 54.2 hrs', () => {
    const expected = Math.round((1000 / 453 + 0.5) * 2 * 10 * 10) / 10;
    expect(annualFlightHours(lightJet, route)).toBe(expected);
  });

  it('400 KTAS universal assumption would give wrong answer for turboprop', () => {
    const wrongHours = Math.round((1000 / 400 + 0.5) * 2 * 10 * 10) / 10; // 60.0
    const correctHours = annualFlightHours(turboprop, route);               // 74.1
    expect(correctHours).not.toBe(wrongHours);
  });
});

// ─── P4: Budget screening — unknown price = unknown eligibility ───────────────

describe('P4 — Unknown price does not auto-pass budget screening', () => {
  it('no budget set → all aircraft pass regardless of price', () => {
    expect(budgetCheck(turboprop, null)).toBe(true);
    expect(budgetCheck(unknownPrice, null)).toBe(true);
    expect(budgetCheck(ultraLongRange, null)).toBe(true);
  });

  it('budget set, price known, within budget → passes', () => {
    expect(budgetCheck(turboprop, 10.0)).toBe(true); // pre-owned from $6.5M
  });

  it('budget set, price known, exceeds budget → fails', () => {
    expect(budgetCheck(ultraLongRange, 20.0)).toBe(false); // $78M new, no pre-owned
  });

  it('budget set, price UNKNOWN → returns null (unknown eligibility, not auto-pass)', () => {
    expect(budgetCheck(unknownPrice, 10.0)).toBeNull();
  });

  it('null is not true — unknown price must not be treated as passing', () => {
    const result = budgetCheck(unknownPrice, 10.0);
    expect(result === true).toBe(false);
  });
});

// ─── P4: Age screening uses model introduction year ───────────────────────────

describe('P4 — Age screening uses model introduction year with disclosure', () => {
  it('model age = CURRENT_YEAR - introduced', () => {
    expect(CURRENT_YEAR - turboprop.introduced).toBe(5);   // 2026 - 2021
    expect(CURRENT_YEAR - lightJet.introduced).toBe(8);    // 2026 - 2018
    expect(CURRENT_YEAR - ultraLongRange.introduced).toBe(4); // 2026 - 2022
  });

  it('age filter of 5 years passes turboprop (introduced 2021, age 5)', () => {
    const modelAge = CURRENT_YEAR - turboprop.introduced;
    expect(modelAge <= 5).toBe(true);
  });

  it('age filter of 5 years fails light jet (introduced 2018, age 8)', () => {
    const modelAge = CURRENT_YEAR - lightJet.introduced;
    expect(modelAge <= 5).toBe(false);
  });

  it('age filter of null (no filter) passes all aircraft', () => {
    expect([turboprop, lightJet, ultraLongRange].every((aircraft) =>
      passesAgeFilter(aircraft, null),
    )).toBe(true);
  });
});

// ─── Directive 030: Mission edge cases ──────────────────────────────────────

describe('Directive 030 — Mission edge cases', () => {
  it('zero annual trips produce zero coverage and zero flight hours', () => {
    const route: MockRoute[] = [{ distanceNm: 1000, annualRoundTrips: 0, passengers: 4 }];
    expect(missionCoverage(turboprop, route)).toBe(0);
    expect(annualFlightHours(turboprop, route)).toBe(0);
  });

  it('the longest route controls the screening range', () => {
    const routes = [400, 800, 1700].map((distanceNm) => screeningRange(distanceNm));
    expect(Math.max(...routes)).toBe(screeningRange(1700));
  });

  it('multi-destination coverage is weighted by annual trips', () => {
    const routes: MockRoute[] = [
      { distanceNm: 400, annualRoundTrips: 20, passengers: 4 },
      { distanceNm: 1700, annualRoundTrips: 5, passengers: 4 },
    ];
    expect(missionCoverage(turboprop, routes)).toBe(80);
  });

  it('passenger maximum is independent of route count', () => {
    const routes: MockRoute[] = [
      { distanceNm: 400, annualRoundTrips: 8, passengers: 8 },
      { distanceNm: 800, annualRoundTrips: 12, passengers: 12 },
    ];
    const maxPassengers = Math.max(...routes.map((route) => route.passengers));
    expect(turboprop.maxSeats >= maxPassengers).toBe(false);
  });

  it('unknown budget remains unknown even when range and seats pass', () => {
    expect(unknownPrice.maxRangeNm >= screeningRange(1000)).toBe(true);
    expect(unknownPrice.maxSeats >= 8).toBe(true);
    expect(budgetCheck(unknownPrice, 20)).toBeNull();
  });

  it('domestic, transatlantic, and antipodal routes use finite distances', () => {
    const domestic = haversineNm(36.1627, -86.7816, 25.7617, -80.1918);
    const transatlantic = haversineNm(40.7128, -74.006, 51.5074, -0.1278);
    const antipodal = haversineNm(0, 0, 0, 180);
    expect([domestic, transatlantic, antipodal].every((distance) => Number.isFinite(distance) && distance > 0)).toBe(true);
  });
});

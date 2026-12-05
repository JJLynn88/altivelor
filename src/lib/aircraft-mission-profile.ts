import { CITIES, haversineNm } from './city-database';
import { SHOWROOM_AIRCRAFT, type ShowroomAircraft } from './showroom-data';

/** Screening margin shared with RangeIntelligencePanel. A planning buffer, not a flight-planning reserve. */
export const SCREENING_MARGIN_PCT = 10;
const BLOCK_ALLOWANCE_HOURS = 0.5;

const BENCHMARK_ROUTES: [string, string][] = [
  ['new-york-ny', 'palm-beach-fl'],
  ['dallas-tx', 'new-york-ny'],
  ['los-angeles-ca', 'new-york-ny'],
  ['new-york-ny', 'london'],
  ['los-angeles-ca', 'tokyo'],
  ['new-york-ny', 'dubai'],
  ['los-angeles-ca', 'sydney'],
  ['london', 'singapore'],
];

export type RouteFit = 'comfortable' | 'marginal' | 'beyond';

export interface BenchmarkRoute {
  from: string;
  to: string;
  distanceNm: number;
  fit: RouteFit;
  /** Distance / cruise speed plus a fixed 30 minute allowance; an estimate, not a flight plan. */
  blockHours: number;
}

export interface MissionSuitability {
  routes: BenchmarkRoute[];
  longestComfortable: BenchmarkRoute | null;
  /** Short statements about the missions this aircraft suits, derived from catalog data. */
  bestFor: string[];
  /** Short statements about where this aircraft is a poorer fit. */
  limits: string[];
}

export interface UtilizationCost {
  hoursPerYear: number;
  totalPerHourUsd: number;
}

export interface OwnershipConsiderations {
  utilization: UtilizationCost[];
  annualFixedCostUsd: number | null;
  variableCostPerHourUsd: number | null;
  charterGrossRatePerHourUsd: number | null;
  /** Flight hours per year at which owning costs the same per hour as the indicative charter rate. */
  breakEvenHoursPerYear: number | null;
  notes: string[];
}

export interface AcquisitionOption {
  id: 'new' | 'pre-owned' | 'charter-first' | 'compare';
  title: string;
  detail: string;
  href: string;
  cta: string;
}

const UTILIZATION_STEPS = [100, 200, 400];

function cityName(id: string): string {
  const city = CITIES.find((item) => item.id === id);
  return city ? city.name : id;
}

export function classifyRoute(distanceNm: number, maxRangeNm: number): RouteFit {
  const planningRange = maxRangeNm * (1 - SCREENING_MARGIN_PCT / 100);
  if (distanceNm <= planningRange * 0.9) return 'comfortable';
  if (distanceNm <= planningRange) return 'marginal';
  return 'beyond';
}

function benchmarkRoutes(aircraft: ShowroomAircraft): BenchmarkRoute[] {
  return BENCHMARK_ROUTES.flatMap(([fromId, toId]) => {
    const from = CITIES.find((city) => city.id === fromId);
    const to = CITIES.find((city) => city.id === toId);
    if (!from || !to) return [];
    const distanceNm = Math.round(haversineNm(from.lat, from.lon, to.lat, to.lon));
    return [{
      from: cityName(fromId),
      to: cityName(toId),
      distanceNm,
      fit: classifyRoute(distanceNm, aircraft.maxRangeNm),
      blockHours: Math.round((distanceNm / aircraft.maxCruiseSpeedKtas + BLOCK_ALLOWANCE_HOURS) * 10) / 10,
    }];
  });
}

export function buildMissionSuitability(aircraft: ShowroomAircraft): MissionSuitability {
  const routes = benchmarkRoutes(aircraft);
  const comfortable = routes.filter((route) => route.fit === 'comfortable');
  const longestComfortable = comfortable.length > 0
    ? comfortable.reduce((best, route) => (route.distanceNm > best.distanceNm ? route : best))
    : null;

  const bestFor: string[] = [];
  const limits: string[] = [];

  if (!longestComfortable) {
    bestFor.push(`Short regional hops inside roughly ${Math.round(aircraft.maxRangeNm * 0.8).toLocaleString()} nm of planning range.`);
  } else if (longestComfortable.distanceNm >= 5000) {
    bestFor.push(`Intercontinental nonstop missions such as ${longestComfortable.from}–${longestComfortable.to} (${longestComfortable.distanceNm.toLocaleString()} nm).`);
  } else if (longestComfortable.distanceNm >= 2800) {
    bestFor.push(`Transcontinental and transatlantic sectors such as ${longestComfortable.from}–${longestComfortable.to} (${longestComfortable.distanceNm.toLocaleString()} nm).`);
  } else if (longestComfortable.distanceNm >= 1500) {
    bestFor.push(`Coast-to-coast style sectors such as ${longestComfortable.from}–${longestComfortable.to} (${longestComfortable.distanceNm.toLocaleString()} nm).`);
  } else {
    bestFor.push(`Regional business trips such as ${longestComfortable.from}–${longestComfortable.to} (${longestComfortable.distanceNm.toLocaleString()} nm).`);
  }

  const seats = aircraft.typicalSeats;
  if (seats >= 12) bestFor.push(`Executive teams and delegations: ${seats} typical seats, up to ${aircraft.maxSeats} in high-density layouts.`);
  else if (seats >= 8) bestFor.push(`Small teams and family travel: ${seats} typical seats.`);
  else bestFor.push(`Owner-pilot and small-party travel: ${seats} typical seats, ${aircraft.maxSeats} maximum.`);

  if (aircraft.sleepingBerths) bestFor.push(`Overnight comfort: up to ${aircraft.sleepingBerths} sleeping berths in suitable layouts.`);
  if (aircraft.features.fullStandingHeight === 'standard') bestFor.push(`Full standing height in the cabin (${aircraft.cabinHeightIn} in).`);
  if (aircraft.takeoffFieldLengthFt) {
    bestFor.push(`Short-field access: published takeoff field length of ${aircraft.takeoffFieldLengthFt.toLocaleString()} ft at MTOW, ISA, sea level.`);
  }

  const beyond = routes.filter((route) => route.fit === 'beyond');
  if (beyond.length > 0) {
    limits.push(`Beyond planning range on the benchmark sectors ${beyond.slice(0, 2).map((route) => `${route.from}–${route.to}`).join(' and ')}${beyond.length > 2 ? ' and others' : ''}.`);
  }
  if (aircraft.features.standaloneGalley === 'not-available') limits.push('No standalone galley; catering is limited to refreshment-centre service.');
  if (aircraft.features.privateLavatory === 'not-available') limits.push('No private lavatory, which matters on sectors beyond about two hours.');
  if (aircraft.features.fullStandingHeight === 'not-available') limits.push('Cabin height does not allow standing upright.');
  if (!aircraft.takeoffFieldLengthFt) limits.push('Takeoff field length is not on file; verify runway performance for each airport.');

  return { routes, longestComfortable, bestFor, limits };
}

export function buildOwnershipConsiderations(aircraft: ShowroomAircraft): OwnershipConsiderations {
  const costs = aircraft.indicativeCosts;
  const fixed = costs.annualFixedCostUsd;
  const variable = costs.variableCostPerHourUsd;
  const utilization = fixed !== null && variable !== null
    ? UTILIZATION_STEPS.map((hoursPerYear) => ({
        hoursPerYear,
        totalPerHourUsd: Math.round(fixed / hoursPerYear + variable),
      }))
    : [];

  const charter = costs.charterGrossRatePerHourUsd;
  // Owning breaks even where fixed/h + variable equals the charter rate: h = fixed / (charter - variable).
  const breakEvenHoursPerYear = fixed !== null && variable !== null && charter !== null && charter > variable
    ? Math.round(fixed / (charter - variable))
    : null;

  const notes: string[] = [];
  if (fixed !== null) notes.push('Fixed costs cover crew, insurance, hangar and management and are paid whether or not the aircraft flies.');
  if (utilization.length > 0) notes.push('Cost per flight hour falls steeply as annual utilization rises; below about 100 hours a year, charter or a managed program usually costs less.');
  if (breakEvenHoursPerYear !== null) notes.push(`At the indicative figures, owning matches the charter rate at roughly ${breakEvenHoursPerYear.toLocaleString()} flight hours a year.`);
  notes.push('Indicative only. These are not appraisals, quotations or guarantees; request a program-specific estimate before deciding.');

  return {
    utilization,
    annualFixedCostUsd: fixed,
    variableCostPerHourUsd: variable,
    charterGrossRatePerHourUsd: charter,
    breakEvenHoursPerYear,
    notes,
  };
}

/** Nearest alternatives: same cabin class first, then closest published range. */
export function findComparisonPeers(aircraft: ShowroomAircraft, count = 2): ShowroomAircraft[] {
  return SHOWROOM_AIRCRAFT
    .filter((other) => other.id !== aircraft.id)
    .map((other) => ({
      other,
      score: (other.cabinClass === aircraft.cabinClass ? 0 : 10)
        + Math.abs(Math.log(other.maxRangeNm / aircraft.maxRangeNm)),
    }))
    .sort((a, b) => a.score - b.score)
    .slice(0, count)
    .map((item) => item.other);
}

export function buildAcquisitionOptions(aircraft: ShowroomAircraft): AcquisitionOption[] {
  const costs = aircraft.indicativeCosts;
  const peers = findComparisonPeers(aircraft);
  const options: AcquisitionOption[] = [];

  if (costs.newListPriceUsdM !== null) {
    options.push({
      id: 'new',
      title: 'New production slot',
      detail: `Indicative new list price about $${costs.newListPriceUsdM}M${costs.listPriceSourceNote ? '' : ' (no dated manufacturer source on file)'}. Delivery timing and specification are set by the manufacturer.`,
      href: `/ownership-intelligence?aircraft=${encodeURIComponent(aircraft.fullName)}`,
      cta: 'Model ownership costs',
    });
  }
  if (costs.preOwnedRangeUsdM !== null) {
    options.push({
      id: 'pre-owned',
      title: 'Pre-owned acquisition',
      detail: `Indicative ${costs.preOwnedYear ?? 'recent'} model-year range $${costs.preOwnedRangeUsdM[0]}M–$${costs.preOwnedRangeUsdM[1]}M. Altivelor does not list a specific airframe until its documents are verified.`,
      href: '/aircraft-exchange',
      cta: 'Open Aircraft Exchange',
    });
  }
  options.push({
    id: 'charter-first',
    title: 'Charter before you commit',
    detail: costs.charterGrossRatePerHourUsd !== null
      ? `Indicative charter rate about $${costs.charterGrossRatePerHourUsd.toLocaleString()} per flight hour. Fly the type on real missions first.`
      : 'Fly the type on real missions through the charter network before committing.',
    href: `/charter-network?aircraft=${encodeURIComponent(aircraft.id)}`,
    cta: 'View charter network',
  });
  if (peers.length > 0) {
    options.push({
      id: 'compare',
      title: 'Compare nearest alternatives',
      detail: `Side by side with ${peers.map((peer) => peer.model).join(' and ')}.`,
      href: `/virtual-showroom/compare?ids=${[aircraft, ...peers].map((item) => item.id).join(',')}`,
      cta: 'Compare aircraft',
    });
  }
  return options;
}

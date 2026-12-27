/**
 * Altivelor Mission Studio — Split-Screen Travel Profile Planner
 *
 * CTO Directive 005: Cinematic header, 40/60 split-screen desktop layout,
 * live D3 mission map, compact inputs, three recommendation categories.
 *
 * IMPORTANT DISCLAIMER: Aircraft recommendations from this tool are
 * preliminary screening results only. They are based on published
 * manufacturer range specifications and do not account for:
 * - Actual payload (passengers + baggage + fuel)
 * - Wind and weather conditions
 * - Specific airport performance requirements
 * - Regulatory requirements
 * - Operator-specific performance data
 *
 * All recommendations require professional operational performance
 * validation by a qualified aviation advisor before any acquisition decision.
 */

import { useState, useCallback, useRef, useEffect, useId } from 'react';
import { aircraftPath, charterPath, comparePath, ownershipPath } from '@/lib/aircraft-assets';
import { Helmet } from '@dr.pogodin/react-helmet';
import { Link, useSearchParams } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  Plane, MapPin, Users, ChevronRight,
  Search, X, Info, ArrowRight, ChevronDown,
  BarChart2, Clock, Ruler, Star, CheckCircle,
} from 'lucide-react';
import { mission_studio } from 'virtual:content';
import {
  CITIES,
  haversineNm,
  searchCities,
  formatCity,
  type City,
} from '@/lib/city-database';
import { SHOWROOM_AIRCRAFT } from '@/lib/showroom-data';
import AircraftExteriorMedia from '@/components/AircraftExteriorMedia';
import MissionMap from '@/components/MissionMap';
import { AIRPORT_COORDINATE_SOURCE, DEFAULT_SCREENING_MARGIN_PCT, screeningRange, searchMissionLocations, seatsCoverRoute } from '@/lib/mission-screening';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Destination {
  id: string;
  city: City;
  annualRoundTrips: number;
  typicalPassengers: number;
  isLongDistance: boolean;
  charterCandidate: boolean;
  notes: string;
}

interface TravelProfile {
  homeCity: City | null;
  screeningMarginPct: number;
  preferredFbo: string;
  destinations: Destination[];
  maxPassengers: number;
  maxBudgetUsdM: number | null;
  maxAircraftAgeYears: number | null;
  aircraftTypeFilter: 'jets' | 'turboprops' | 'both';
}

interface RouteAnalysis {
  destinationId: string;
  cityName: string;
  distanceNm: number;
  distanceWithMarginNm: number;
  /** Hours per leg at 400 KTAS + 0.5 h overhead — profile-level estimate only.
   *  Per-aircraft hours are computed in recommendAircraft using maxCruiseSpeedKtas. */
  annualHours: number;
  annualTrips: number;
  passengers: number;
  isLongDistance: boolean;
  charterCandidate: boolean;
}

interface ProfileSummary {
  longestRouteNm: number;
  longestRouteCityName: string;
  /** Screening range = longest route × (1 + selected screening margin).
   *  Used for preliminary range pass/fail only. Mission coverage uses per-route analysis. */
  screeningRangeNm: number;
  totalAnnualHours: number;
  totalAnnualTrips: number;
  maxPassengers: number;
  routes: RouteAnalysis[];
}

interface AircraftRecommendation {
  id: string;
  manufacturer: string;
  model: string;
  fullName: string;
  cabinClass: string;
  maxRangeNm: number;
  typicalSeats: number;
  maxSeats: number;
  cabinHeightIn: number;
  cabinWidthIn: number;
  introduced: number;
  rangeMarginPct: number;
  /** Percentage of annual round-trips this aircraft can serve (range + seats). */
  missionCoveragePct: number;
  servedTrips: number;
  /** Annual flight hours computed using this aircraft's maxCruiseSpeedKtas. */
  annualFlightHours: number;
  meetsPassengerReq: boolean;
  meetsRangeReq: boolean;

  /** false when budget is set AND price is known AND exceeds budget.
   *  null (unknown) when budget is set but price is not published — never auto-passes. */
  meetsBudgetReq: boolean | null;
  overallFit: 'excellent' | 'good' | 'marginal' | 'insufficient' | 'unknown-budget';
  fitNotes: string[];
  showroomId: string | null;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function generateId(): string {
  return Math.random().toString(36).slice(2, 9);
}

function getShowroomId(manufacturer: string, model: string): string | null {
  const aircraft = SHOWROOM_AIRCRAFT.find(
    (a) => a.manufacturer === manufacturer && a.model === model
  );
  return aircraft?.id ?? null;
}

function analyzeProfile(profile: TravelProfile): ProfileSummary | null {
  if (!profile.homeCity || profile.destinations.length === 0) return null;

  const routes: RouteAnalysis[] = profile.destinations.map((dest) => {
    const distanceNm = Math.round(
      haversineNm(profile.homeCity!.lat, profile.homeCity!.lon, dest.city.lat, dest.city.lon)
    );
    const distanceWithMarginNm = screeningRange(distanceNm, profile.screeningMarginPct);
    // Profile-level estimate only — uses 400 KTAS as a neutral baseline.
    // Per-aircraft flight hours are computed in recommendAircraft using maxCruiseSpeedKtas.
    const hoursPerLeg = distanceNm / 400 + 0.5;
    const annualHours = hoursPerLeg * 2 * dest.annualRoundTrips;
    return {
      destinationId: dest.id,
      cityName: formatCity(dest.city),
      distanceNm,
      distanceWithMarginNm,
      annualHours: Math.round(annualHours * 10) / 10,
      annualTrips: dest.annualRoundTrips,
      passengers: dest.typicalPassengers,
      isLongDistance: dest.isLongDistance,
      charterCandidate: dest.charterCandidate,
    };
  });

  const longestRoute = routes.reduce((max, r) => (r.distanceNm > max.distanceNm ? r : max), routes[0]);
  const totalAnnualHours = routes.reduce((sum, r) => sum + r.annualHours, 0);
  const totalAnnualTrips = routes.reduce((sum, r) => sum + r.annualTrips, 0);

  return {
    longestRouteNm: longestRoute.distanceNm,
    longestRouteCityName: longestRoute.cityName,
    // P5: consistent formula — required range = route distance × (1 + margin)
    screeningRangeNm: screeningRange(longestRoute.distanceNm, profile.screeningMarginPct),
    totalAnnualHours: Math.round(totalAnnualHours * 10) / 10,
    totalAnnualTrips,
    maxPassengers: profile.maxPassengers,
    routes,
  };
}

function recommendAircraft(profile: TravelProfile, summary: ProfileSummary): AircraftRecommendation[] {
  return SHOWROOM_AIRCRAFT
    .filter((a) => {
      if (profile.aircraftTypeFilter === 'jets' && a.cabinClass === 'Turboprop') return false;
      if (profile.aircraftTypeFilter === 'turboprops' && a.cabinClass !== 'Turboprop') return false;
      return true;
    })
    .map((a) => {
      // P5: consistent range formula — required = route × (1 + margin)
      const rangeMarginPct = ((a.maxRangeNm - summary.screeningRangeNm) / summary.screeningRangeNm) * 100;
      const meetsRangeReq = a.maxRangeNm >= summary.screeningRangeNm;
      const meetsPassengerReq = a.maxSeats >= summary.maxPassengers;

      // P4: unknown price = unknown budget eligibility — never auto-passes.
      // meetsBudgetReq is null when price is unpublished and a budget is set.
      let meetsBudgetReq: boolean | null;
      if (profile.maxBudgetUsdM === null) {
        meetsBudgetReq = true; // no budget filter set
      } else if (a.indicativeCosts.newListPriceUsdM === null && a.indicativeCosts.preOwnedRangeUsdM === null) {
        meetsBudgetReq = null; // price unknown — eligibility unknown
      } else {
        const newOk = a.indicativeCosts.newListPriceUsdM !== null &&
          a.indicativeCosts.newListPriceUsdM <= profile.maxBudgetUsdM;
        const preOwnedOk = a.indicativeCosts.preOwnedRangeUsdM !== null &&
          a.indicativeCosts.preOwnedRangeUsdM[0] <= profile.maxBudgetUsdM;
        meetsBudgetReq = newOk || preOwnedOk;
      }

      // P4: mission coverage % — what fraction of annual trips can this aircraft serve?
      // A trip is served when: aircraft range ≥ route distance × (1 + margin) AND seats ≥ passengers.
      const coveredRoutes = summary.routes.filter((r) => {
        const rangeOk = a.maxRangeNm >= r.distanceWithMarginNm;
        const seatsOk = seatsCoverRoute(a.maxSeats, r.passengers, summary.maxPassengers);
        return rangeOk && seatsOk;
      });
      const servedTrips = coveredRoutes.reduce((sum, route) => sum + route.annualTrips, 0);
      const missionCoveragePct = summary.totalAnnualTrips > 0
        ? Math.round((servedTrips / summary.totalAnnualTrips) * 100)
        : 0;

      // P4: per-aircraft flight hours using documented cruise speed
      const cruiseKtas = a.maxCruiseSpeedKtas;
      const annualFlightHours = Math.round(
        coveredRoutes.reduce((sum, r) => {
          const hoursPerLeg = r.distanceNm / cruiseKtas + 0.5;
          return sum + hoursPerLeg * 2 * r.annualTrips;
        }, 0) * 10
      ) / 10;

      const fitNotes: string[] = [];
      if (!meetsRangeReq) fitNotes.push(`Range insufficient: ${a.maxRangeNm.toLocaleString()} NM vs ${summary.screeningRangeNm.toLocaleString()} NM required`);
      if (!meetsPassengerReq) fitNotes.push(`Seats insufficient: ${a.maxSeats} max vs ${summary.maxPassengers} required`);
      if (profile.maxAircraftAgeYears !== null) fitNotes.push('Verify manufacture year against an individual listing for the selected age limit');
      if (meetsBudgetReq === null) fitNotes.push('Acquisition price unavailable — budget eligibility unknown');
      if (meetsBudgetReq === false) fitNotes.push('Indicative acquisition prices exceed the stated budget');
      if (servedTrips < summary.totalAnnualTrips) {
        fitNotes.push(`Covers ${servedTrips} of ${summary.totalAnnualTrips} annual round trips. Consider charter for the remaining trips.`);
      }

      // P4: ranking — mission coverage first, then budget clarity, then economics
      // overallFit reflects mission coverage + hard constraints
      const hardFail = servedTrips === 0 || meetsBudgetReq === false;
      const budgetUnknown = meetsBudgetReq === null;
      let overallFit: AircraftRecommendation['overallFit'];
      if (hardFail) {
        overallFit = 'insufficient';
      } else if (budgetUnknown) {
        overallFit = 'unknown-budget';
      } else if (servedTrips === summary.totalAnnualTrips && rangeMarginPct < 30) {
        overallFit = 'excellent'; // covers all trips without excessive range surplus
      } else if (servedTrips === summary.totalAnnualTrips) {
        overallFit = 'good';
      } else if (missionCoveragePct >= 80) {
        overallFit = 'marginal';
      } else {
        overallFit = 'insufficient';
      }

      return {
        id: a.id,
        manufacturer: a.manufacturer,
        model: a.model,
        fullName: `${a.manufacturer} ${a.model}`,
        cabinClass: a.cabinClass,
        maxRangeNm: a.maxRangeNm,
        typicalSeats: a.typicalSeats,
        maxSeats: a.maxSeats,
        cabinHeightIn: a.cabinHeightIn,
        cabinWidthIn: a.cabinWidthIn,
        introduced: a.introduced,
        rangeMarginPct: Math.round(rangeMarginPct),
        missionCoveragePct,
        servedTrips,
        annualFlightHours,
        meetsPassengerReq,
        meetsRangeReq,
        meetsBudgetReq,
        overallFit,
        fitNotes,
        showroomId: getShowroomId(a.manufacturer, a.model),
      };
    })
    // P4: rank by mission coverage % first, then fit tier, then economics (not excess range)
    .sort((a, b) => {
      const order: Record<AircraftRecommendation['overallFit'], number> = {
        excellent: 0, good: 1, 'unknown-budget': 2, marginal: 3, insufficient: 4,
      };
      const tierDiff = order[a.overallFit] - order[b.overallFit];
      if (tierDiff !== 0) return tierDiff;
      // Within same tier: higher mission coverage first, then lower range margin (right-sized)
      const coverageDiff = b.missionCoveragePct - a.missionCoveragePct;
      if (coverageDiff !== 0) return coverageDiff;
      // Prefer right-sized aircraft: lower range margin = better fit for the mission
      return a.rangeMarginPct - b.rangeMarginPct;
    });
}

// ─── City search sub-component ────────────────────────────────────────────────

interface CitySearchProps {
  value: City | null;
  onChange: (city: City | null) => void;
  placeholder?: string;
  label?: string;
  dark?: boolean;
  unavailableReason?: (city: City) => string | undefined;
}

function CitySearch({ value, onChange, placeholder = 'Search cities…', label, dark = false, unavailableReason }: CitySearchProps) {
  const inputId = useId();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<City[]>([]);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (query.length >= 2) {
      setResults(searchMissionLocations(query, 8));
      setOpen(true);
    } else {
      setResults([]);
    }
  }, [query]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  function handleSelect(city: City) {
    onChange(city);
    setQuery('');
    setOpen(false);
  }

  const inputBase = dark
    ? 'w-full pl-8 pr-3 py-2 text-sm bg-[hsl(var(--navy-deep))] border border-[hsl(var(--gold)/0.25)] text-[hsl(var(--ivory))] placeholder-[hsl(var(--ivory)/0.35)] focus:outline-none focus:border-[hsl(var(--gold)/0.6)] rounded-sm'
    : 'w-full pl-8 pr-3 py-2 text-sm border border-[hsl(var(--border))] rounded-sm bg-white focus:outline-none focus:border-[hsl(var(--navy))]';

  return (
    <div ref={ref} className="relative">
      {label && (
        <label htmlFor={value ? undefined : inputId} className={`block text-[9px] tracking-[0.15em] uppercase mb-1 ${dark ? 'text-[hsl(var(--gold)/0.7)]' : 'text-[hsl(var(--muted-foreground))]'}`}
          style={{ fontFamily: 'var(--font-sans)' }}>
          {label}
        </label>
      )}
      {value ? (
        <div className={`flex items-center justify-between px-3 py-2 rounded-sm border text-sm ${dark ? 'bg-[hsl(var(--navy-deep))] border-[hsl(var(--gold)/0.35)] text-[hsl(var(--ivory))]' : 'bg-[hsl(var(--ivory))] border-[hsl(var(--border))] text-[hsl(var(--navy))]'}`}>
          <div className="flex items-center gap-2 min-w-0">
            <MapPin className={`w-3.5 h-3.5 shrink-0 ${dark ? 'text-[hsl(var(--gold))]' : 'text-[hsl(var(--gold))]'}`} />
            <span className="truncate font-medium">{formatCity(value)}</span>
          </div>
          <button onClick={() => onChange(null)} className={`ml-2 shrink-0 ${dark ? 'text-[hsl(var(--ivory)/0.4)] hover:text-[hsl(var(--ivory))]' : 'text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--destructive))]'}`} aria-label={label ? `Clear ${label.toLowerCase()}` : 'Clear'}>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="relative">
          <Search className={`absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 ${dark ? 'text-[hsl(var(--gold)/0.5)]' : 'text-[hsl(var(--muted-foreground))]'}`} />
          <input
            id={inputId}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setOpen(true)}
            onKeyDown={(event) => { if (event.key === 'Escape') setOpen(false); }}
            placeholder={placeholder}
            className={inputBase}
          />
        </div>
      )}
      <AnimatePresence>
        {open && results.length > 0 && !value && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.12 }}
            className="absolute z-50 top-full mt-1 w-full shadow-lg max-h-52 overflow-y-auto"
            style={{ background: dark ? 'hsl(var(--navy-deep))' : 'white', border: `1px solid ${dark ? 'hsl(var(--gold)/0.3)' : 'hsl(var(--border))'}`, borderRadius: '2px' }}>
            {results.map((city) => {
              const reason = unavailableReason?.(city);
              return (
              <button key={city.id} type="button" disabled={Boolean(reason)} onClick={() => handleSelect(city)}
                className={`w-full text-left px-3 py-2 text-sm flex flex-wrap items-center gap-x-2 gap-y-1 transition-colors disabled:opacity-60 ${dark ? 'text-[hsl(var(--ivory))] enabled:hover:bg-[hsl(var(--navy))]' : 'enabled:hover:bg-[hsl(var(--muted))]'}`}>
                <MapPin className={`w-3 h-3 shrink-0 ${dark ? 'text-[hsl(var(--gold)/0.6)]' : 'text-[hsl(var(--muted-foreground))]'}`} />
                <span className="font-medium">{city.name}</span>
                <span className={`text-xs ${dark ? 'text-[hsl(var(--ivory)/0.45)]' : 'text-[hsl(var(--muted-foreground))]'}`}>
                  {city.state ? `${city.state}, ` : ''}{city.country}
                </span>
                {reason && <span className="basis-full pl-5 text-xs">{reason}</span>}
              </button>
              );
            })}
          </motion.div>
        )}
        {open && query.length >= 2 && results.length === 0 && !value && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute z-50 top-full mt-1 w-full px-3 py-2 text-sm"
            style={{ background: dark ? 'hsl(var(--navy-deep))' : 'white', border: `1px solid ${dark ? 'hsl(var(--gold)/0.2)' : 'hsl(var(--border))'}`, borderRadius: '2px', color: dark ? 'hsl(var(--ivory)/0.5)' : 'hsl(var(--muted-foreground))' }}>
            No cities found for "{query}"
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Fit badge ────────────────────────────────────────────────────────────────

function FitBadge({ fit }: { fit: AircraftRecommendation['overallFit'] }) {
  const config: Record<AircraftRecommendation['overallFit'], { label: string; className: string }> = {
    excellent:        { label: 'Excellent fit',     className: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
    good:             { label: 'Good fit',           className: 'bg-blue-100 text-blue-800 border-blue-200' },
    'unknown-budget': { label: 'Price unknown',      className: 'bg-amber-100 text-amber-800 border-amber-200' },
    marginal:         { label: 'Partial coverage',   className: 'bg-orange-100 text-orange-800 border-orange-200' },
    insufficient:     { label: 'Insufficient',       className: 'bg-red-100 text-red-800 border-red-200' },
  };
  const c = config[fit];
  return (
    <span className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded border ${c.className}`}>
      {c.label}
    </span>
  );
}

// ─── Live stats strip ─────────────────────────────────────────────────────────

function LiveStats({ profile, summary }: { profile: TravelProfile; summary: ProfileSummary | null }) {
  const totalTrips = profile.destinations.reduce((s, d) => s + d.annualRoundTrips, 0);
  const maxPax = Math.max(profile.maxPassengers, ...profile.destinations.map((d) => d.typicalPassengers));

  const stats = [
    { label: 'Round trips/yr', value: summary ? summary.totalAnnualTrips.toString() : totalTrips.toString() },
    { label: 'Flight legs/yr', value: summary ? (summary.totalAnnualTrips * 2).toString() : (totalTrips * 2).toString() },
    { label: 'Est. hours/yr', value: summary ? `~${summary.totalAnnualHours}` : '—' },
    { label: 'Max passengers', value: maxPax.toString() },
    { label: 'Longest route', value: summary ? `${summary.longestRouteNm.toLocaleString()} NM` : '—' },
    { label: 'Screening range', value: summary ? `${summary.screeningRangeNm.toLocaleString()} NM` : '—' },
  ];

  return (
    <div className="grid grid-cols-3 gap-px" style={{ background: 'hsl(var(--gold)/0.15)' }}>
      {stats.map(({ label, value }) => (
        <div key={label} className="px-3 py-2.5" style={{ background: 'hsl(var(--navy-deep))' }}>
          <div className="text-base font-normal tabular-nums" style={{ fontFamily: 'var(--font-heading)', color: 'hsl(var(--gold))' }}>
            {value}
          </div>
          <div className="text-[9px] tracking-[0.1em] uppercase mt-0.5" style={{ fontFamily: 'var(--font-sans)', color: 'hsl(var(--ivory)/0.45)' }}>
            {label}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function MissionStudioPage() {
  const [searchParams] = useSearchParams();
  const fromCity = searchParams.get('from');

  const [profile, setProfile] = useState<TravelProfile>({
    homeCity: null,
    screeningMarginPct: DEFAULT_SCREENING_MARGIN_PCT,
    preferredFbo: '',
    destinations: [],
    maxPassengers: 4,
    maxBudgetUsdM: null,
    maxAircraftAgeYears: null,
    aircraftTypeFilter: 'both',
  });

  // Pre-populate home city from ?from= query param
  useEffect(() => {
    if (!fromCity) return;
    const matches = searchCities(fromCity, 1);
    if (matches.length > 0) {
      const city = matches[0];
      setProfile((p) => p.destinations.some((dest) => dest.city.id === city.id) ? p : { ...p, homeCity: city });
    }
  }, [fromCity]);

  const [comparison, setComparison] = useState<string[]>([]);
  const [summary, setSummary] = useState<ProfileSummary | null>(null);
  const [recommendations, setRecommendations] = useState<AircraftRecommendation[]>([]);
  const [hasAnalyzed, setHasAnalyzed] = useState(false);
  const [disclaimerExpanded, setDisclaimerExpanded] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);

  // Live summary updates as profile changes
  useEffect(() => {
    const s = analyzeProfile(profile);
    setSummary(s);
    if (s && hasAnalyzed) {
      setRecommendations(recommendAircraft(profile, s));
    }
  }, [profile, hasAnalyzed]);

  function addDestination(city: City) {
    if (profile.homeCity?.id === city.id || profile.destinations.some((d) => d.city.id === city.id)) return;
    const dest: Destination = {
      id: generateId(),
      city,
      annualRoundTrips: 4,
      typicalPassengers: profile.maxPassengers,
      isLongDistance: false,
      charterCandidate: false,
      notes: '',
    };
    setProfile((p) => ({ ...p, destinations: [...p.destinations, dest] }));
  }

  function removeDestination(id: string) {
    setProfile((p) => ({ ...p, destinations: p.destinations.filter((d) => d.id !== id) }));
  }

  function updateDestination(id: string, updates: Partial<Destination>) {
    setProfile((p) => ({
      ...p,
      destinations: p.destinations.map((d) => (d.id === id ? { ...d, ...updates } : d)),
    }));
  }

  const handleAnalyze = useCallback(() => {
    const s = analyzeProfile(profile);
    if (!s) return;
    const recs = recommendAircraft(profile, s);
    setSummary(s);
    setRecommendations(recs);
    setHasAnalyzed(true);
    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  }, [profile]);

  const canAnalyze = profile.homeCity !== null && profile.destinations.length > 0;
  const CITIES_COUNT = CITIES.length;

  // Budget display
  const budgetOptions = [5, 10, 15, 20, 25, 30, 40, 50, 75, 100];
  const ageOptions = [5, 10, 15, 20, null] as const;

  return (
    <>
      <Helmet>
        <title>Mission Studio — Travel Profile & Aircraft Planner | Altivelor</title>
        <meta name="description" content="Define your complete travel profile — home city, destinations, annual trips, passenger counts — and receive aircraft recommendations matched to your full travel pattern." />
        <meta property="og:title" content="Mission Studio — Travel Profile & Aircraft Planner | Altivelor" />
        <meta property="og:description" content="City-based private aviation travel planner. Define your travel profile and match aircraft to your complete mission requirements." />
        <meta property="og:type" content="website" />
      </Helmet>

      <main>
        {/* ── Cinematic Header ─────────────────────────────────────────── */}
        <section className="relative overflow-hidden" style={{ height: 'clamp(220px, 30vw, 340px)' }}>
          <img
            src="/media/hero/runway-sunset.jpg"
            alt=""
            className="absolute inset-0 w-full h-full object-cover"
            loading="eager"
            fetchPriority="high"
            width={1920}
            height={1280}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[hsl(var(--navy-deep)/0.92)] via-[hsl(var(--navy)/0.75)] to-[hsl(var(--navy)/0.35)] pointer-events-none" />
          <div className="absolute inset-0 flex flex-col justify-end pb-8 px-6 lg:px-12 max-w-[1440px] mx-auto w-full">
            <p className="text-[9px] tracking-[0.25em] uppercase mb-2" style={{ fontFamily: 'var(--font-sans)', color: 'hsl(var(--gold))' }}>
              Private Aviation / Mission Studio
            </p>
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-normal mb-2" style={{ fontFamily: 'var(--font-heading)', color: 'hsl(var(--ivory))' }}>
              Where does life take you?
            </h1>
            <p className="text-sm md:text-base max-w-xl" style={{ fontFamily: 'var(--font-sans)', color: 'hsl(var(--ivory)/0.7)' }}>
              Discover the aircraft that fits your lifestyle, destinations and investment objectives.
            </p>
          </div>
          <p className="absolute bottom-2 right-4 text-[10px] text-white/75">Altivelor concept image</p>
        </section>


        {/* ── Acquisition Journey Progress ───────────────────────────── */}
        <section style={{ background: 'hsl(var(--navy-deep))', borderBottom: '1px solid hsl(var(--gold)/0.12)' }}>
          <div className="max-w-[1440px] mx-auto px-6 lg:px-12 py-6">
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 sm:gap-1 items-center">
              {([ 
                { n: 1, label: 'Travel Profile',      active: true  },
                { n: 2, label: 'Aircraft Selection',  active: false },
                { n: 3, label: 'Cabin Experience',    active: false },
                { n: 4, label: 'Ownership Economics', active: false },
                { n: 5, label: 'Acquisition',         active: false },
              ] as { n: number; label: string; active: boolean }[]).map(({ n, label, active }, i) => (
                <div key={n} className="flex items-center gap-2 sm:gap-0">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold shrink-0"
                      style={{
                        background: active ? 'hsl(var(--gold))' : 'hsl(var(--navy)/0.8)',
                        border: active ? 'none' : '1px solid hsl(var(--gold)/0.3)',
                        color: active ? 'hsl(var(--navy-deep))' : 'hsl(var(--gold)/0.6)',
                        fontFamily: 'var(--font-sans)',
                      }}>
                      {n}
                    </div>
                    <span className="text-xs sm:text-[11px] whitespace-nowrap"
                      style={{ color: active ? 'hsl(var(--ivory))' : 'hsl(var(--ivory)/0.45)', fontFamily: 'var(--font-sans)' }}>
                      {label}
                    </span>
                  </div>
                  {i < 4 && (
                    <div className="hidden" aria-hidden="true" />
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Split-Screen ─────────────────────────────────────────────── */}
        <div className="flex flex-col lg:flex-row" style={{ minHeight: '600px', background: 'hsl(var(--navy-deep))' }}>

          {/* LEFT PANEL — 40% — Inputs */}
          <div className="w-full lg:w-[40%] flex flex-col overflow-y-auto"
            style={{ borderRight: '1px solid hsl(var(--gold)/0.15)', maxHeight: 'calc(100vh - 80px)' }}>

            {/* Panel header */}
            <div className="px-5 py-4 shrink-0" style={{ borderBottom: '1px solid hsl(var(--gold)/0.12)' }}>
              <p className="text-[9px] tracking-[0.2em] uppercase" style={{ fontFamily: 'var(--font-sans)', color: 'hsl(var(--gold)/0.7)' }}>
                Your travel profile
              </p>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">

              {/* Home city */}
              <div>
                <CitySearch
                  value={profile.homeCity}
                  onChange={(city) => setProfile((p) => ({ ...p, homeCity: city }))}
                  placeholder={`Search ${CITIES_COUNT} cities…`}
                  label="Primary home city"
                  unavailableReason={(city) => profile.destinations.some((dest) => dest.city.id === city.id) ? 'Already a destination' : undefined}
                  dark
                />
              </div>

              {/* Destinations */}
              <div>
                <p className="text-[9px] tracking-[0.15em] uppercase mb-2" style={{ fontFamily: 'var(--font-sans)', color: 'hsl(var(--gold)/0.7)' }}>
                  Recurring destinations
                </p>

                {/* Destination list */}
                {profile.destinations.length > 0 && (
                  <div className="space-y-2 mb-3">
                    {profile.destinations.map((dest) => {
                      const distNm = profile.homeCity
                        ? Math.round(haversineNm(profile.homeCity.lat, profile.homeCity.lon, dest.city.lat, dest.city.lon))
                        : null;
                      return (
                        <div key={dest.id} className="rounded-sm p-3"
                          style={{ background: 'hsl(var(--navy)/0.6)', border: '1px solid hsl(var(--gold)/0.15)' }}>
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <MapPin className="w-3 h-3 shrink-0" style={{ color: 'hsl(var(--gold))' }} />
                              <span className="text-sm font-medium truncate" style={{ color: 'hsl(var(--ivory))' }}>
                                {dest.city.name}
                              </span>
                              {distNm && (
                                <span className="text-[10px] shrink-0" style={{ color: 'hsl(var(--ivory)/0.4)' }}>
                                  {distNm.toLocaleString()} NM
                                </span>
                              )}
                            </div>
                            <button onClick={() => removeDestination(dest.id)}
                              className="shrink-0 ml-2" style={{ color: 'hsl(var(--ivory)/0.35)' }}
                              aria-label={`Remove ${dest.city.name}`}>
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[9px] tracking-[0.1em] uppercase mb-1" style={{ color: 'hsl(var(--ivory)/0.4)', fontFamily: 'var(--font-sans)' }}>
                                Round trips/yr
                              </label>
                              <select
                                value={dest.annualRoundTrips}
                                onChange={(e) => updateDestination(dest.id, { annualRoundTrips: parseInt(e.target.value) })}
                                className="w-full px-2 py-1.5 text-sm rounded-sm"
                                style={{ background: 'hsl(var(--navy-deep))', border: '1px solid hsl(var(--gold)/0.2)', color: 'hsl(var(--ivory))' }}>
                                {[1,2,3,4,5,6,8,10,12,15,20,24,26,30,36,40,48,52].map((n) => (
                                  <option key={n} value={n}>{n}</option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="block text-[9px] tracking-[0.1em] uppercase mb-1" style={{ color: 'hsl(var(--ivory)/0.4)', fontFamily: 'var(--font-sans)' }}>
                                Passengers
                              </label>
                              <select
                                value={dest.typicalPassengers}
                                onChange={(e) => updateDestination(dest.id, { typicalPassengers: parseInt(e.target.value) })}
                                className="w-full px-2 py-1.5 text-sm rounded-sm"
                                style={{ background: 'hsl(var(--navy-deep))', border: '1px solid hsl(var(--gold)/0.2)', color: 'hsl(var(--ivory))' }}>
                                {[1,2,3,4,5,6,7,8,10,12,14,16,18,19].map((n) => (
                                  <option key={n} value={n}>{n}</option>
                                ))}
                              </select>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Add destination */}
                <CitySearch
                  value={null}
                  onChange={(city) => { if (city) addDestination(city); }}
                  unavailableReason={(city) => {
                    if (profile.homeCity?.id === city.id) return 'Selected as your home city';
                    return profile.destinations.some((dest) => dest.city.id === city.id) ? 'Already a destination' : undefined;
                  }}
                  placeholder="Add a destination…"
                  dark
                />
              </div>

              {/* Requirements */}
              <div style={{ borderTop: '1px solid hsl(var(--gold)/0.12)', paddingTop: '1.25rem' }}>
                <p className="text-[9px] tracking-[0.15em] uppercase mb-3" style={{ fontFamily: 'var(--font-sans)', color: 'hsl(var(--gold)/0.7)' }}>
                  Aircraft requirements
                </p>

                <div className="space-y-3">
                  {/* Max passengers */}
                  <div>
                    <label className="block text-[9px] tracking-[0.1em] uppercase mb-1" style={{ color: 'hsl(var(--ivory)/0.4)', fontFamily: 'var(--font-sans)' }}>
                      Maximum passengers
                    </label>
                    <div className="flex gap-1.5 flex-wrap">
                      {[2,4,6,8,10,12,14,16,19].map((n) => (
                        <button key={n}
                          onClick={() => setProfile((p) => ({ ...p, maxPassengers: n }))}
                          className="px-2.5 py-1 text-xs rounded-sm transition-colors"
                          style={{
                            background: profile.maxPassengers === n ? 'hsl(var(--gold))' : 'hsl(var(--navy-deep))',
                            color: profile.maxPassengers === n ? 'hsl(var(--navy-deep))' : 'hsl(var(--ivory)/0.6)',
                            border: `1px solid ${profile.maxPassengers === n ? 'hsl(var(--gold))' : 'hsl(var(--gold)/0.2)'}`,
                          }}>
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Budget */}
                  <div>
                    <label className="block text-[9px] tracking-[0.1em] uppercase mb-1" style={{ color: 'hsl(var(--ivory)/0.4)', fontFamily: 'var(--font-sans)' }}>
                      Max acquisition budget
                    </label>
                    <div className="flex gap-1.5 flex-wrap">
                      {budgetOptions.map((n) => (
                        <button key={n}
                          onClick={() => setProfile((p) => ({ ...p, maxBudgetUsdM: p.maxBudgetUsdM === n ? null : n }))}
                          className="px-2.5 py-1 text-xs rounded-sm transition-colors"
                          style={{
                            background: profile.maxBudgetUsdM === n ? 'hsl(var(--gold))' : 'hsl(var(--navy-deep))',
                            color: profile.maxBudgetUsdM === n ? 'hsl(var(--navy-deep))' : 'hsl(var(--ivory)/0.6)',
                            border: `1px solid ${profile.maxBudgetUsdM === n ? 'hsl(var(--gold))' : 'hsl(var(--gold)/0.2)'}`,
                          }}>
                          ${n}M
                        </button>
                      ))}
                      {profile.maxBudgetUsdM !== null && (
                        <button onClick={() => setProfile((p) => ({ ...p, maxBudgetUsdM: null }))}
                          className="px-2.5 py-1 text-xs rounded-sm"
                          style={{ background: 'hsl(var(--navy-deep))', color: 'hsl(var(--ivory)/0.4)', border: '1px solid hsl(var(--gold)/0.15)' }}>
                          Any
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Aircraft age */}
                  <div>
                    <label className="block text-[9px] tracking-[0.1em] uppercase mb-1" style={{ color: 'hsl(var(--ivory)/0.4)', fontFamily: 'var(--font-sans)' }}>
                      Maximum aircraft age
                    </label>
                    <div className="flex gap-1.5 flex-wrap">
                      {ageOptions.map((n) => (
                        <button key={n ?? 'any'}
                          onClick={() => setProfile((p) => ({ ...p, maxAircraftAgeYears: n ?? null }))}
                          className="px-2.5 py-1 text-xs rounded-sm transition-colors"
                          style={{
                            background: profile.maxAircraftAgeYears === (n ?? null) ? 'hsl(var(--gold))' : 'hsl(var(--navy-deep))',
                            color: profile.maxAircraftAgeYears === (n ?? null) ? 'hsl(var(--navy-deep))' : 'hsl(var(--ivory)/0.6)',
                            border: `1px solid ${profile.maxAircraftAgeYears === (n ?? null) ? 'hsl(var(--gold))' : 'hsl(var(--gold)/0.2)'}`,
                          }}>
                          {n ? `${n} yrs` : 'Any age'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Aircraft type */}
                  <div>
                    <label className="block text-[9px] tracking-[0.1em] uppercase mb-1" style={{ color: 'hsl(var(--ivory)/0.4)', fontFamily: 'var(--font-sans)' }}>
                      Aircraft preference
                    </label>
                    <div className="flex gap-1.5">
                      {(['both', 'jets', 'turboprops'] as const).map((t) => (
                        <button key={t}
                          onClick={() => setProfile((p) => ({ ...p, aircraftTypeFilter: t }))}
                          className="px-2.5 py-1 text-xs rounded-sm transition-colors capitalize"
                          style={{
                            background: profile.aircraftTypeFilter === t ? 'hsl(var(--gold))' : 'hsl(var(--navy-deep))',
                            color: profile.aircraftTypeFilter === t ? 'hsl(var(--navy-deep))' : 'hsl(var(--ivory)/0.6)',
                            border: `1px solid ${profile.aircraftTypeFilter === t ? 'hsl(var(--gold))' : 'hsl(var(--gold)/0.2)'}`,
                          }}>
                          {t === 'both' ? 'All aircraft' : t === 'jets' ? 'Private jets' : 'Turboprops'}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-sm text-[hsl(var(--ivory))]">Preliminary range margin
                  <select className="mt-1 block w-full bg-[hsl(var(--navy))] p-2" value={profile.screeningMarginPct}
                    onChange={event => setProfile(current => ({ ...current, screeningMarginPct: Number(event.target.value) }))}>
                    {[0, 5, 10, 15, 20, 25, 30, 40, 50].map(value => <option key={value} value={value}>{value}%</option>)}
                  </select>
                </label>
                <label className="text-sm text-[hsl(var(--ivory))]">Preferred FBO
                  <input className="mt-1 block w-full bg-[hsl(var(--navy))] p-2" maxLength={100} value={profile.preferredFbo}
                    onChange={event => setProfile(current => ({ ...current, preferredFbo: event.target.value }))} />
                </label>
              </div>
              {profile.homeCity?.airportElevationFt != null && <p className="text-xs text-[hsl(var(--ivory))]">Home airport elevation {profile.homeCity.airportElevationFt.toLocaleString()} ft MSL</p>}

              {/* Disclaimer (collapsible) */}
              <div style={{ borderTop: '1px solid hsl(var(--gold)/0.12)', paddingTop: '1rem' }}>
                <button
                  onClick={() => setDisclaimerExpanded((v) => !v)}
                  className="flex items-center gap-2 text-[9px] tracking-[0.1em] uppercase w-full text-left"
                  style={{ color: 'hsl(var(--ivory)/0.35)', fontFamily: 'var(--font-sans)' }}>
                  <Info className="w-3 h-3 shrink-0" />
                  Aircraft performance and methodology
                  <ChevronDown className={`w-3 h-3 ml-auto transition-transform ${disclaimerExpanded ? 'rotate-180' : ''}`} />
                </button>
                <AnimatePresence>
                  {disclaimerExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden">
                      <p className="mt-2 text-[10px] leading-relaxed" style={{ color: 'hsl(var(--ivory)/0.4)', fontFamily: 'var(--font-sans)' }}>
                        {mission_studio.disclaimer} Distances use great-circle geometry between the selected airport locations or city centers. Elevation is reference information. The selected {profile.screeningMarginPct}% margin applies only to preliminary range screening. Operational reserves, runway performance and payload require professional validation. <a className="underline" href={AIRPORT_COORDINATE_SOURCE}>Airport data source</a>. Annual hours estimated at 400 ktas average cruise speed plus 0.5 hr overhead per leg.
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Analyze CTA */}
              <button
                onClick={handleAnalyze}
                disabled={!canAnalyze}
                className="w-full py-3 text-sm font-medium tracking-[0.1em] uppercase transition-all disabled:opacity-30"
                style={{
                  background: canAnalyze ? 'hsl(var(--gold))' : 'hsl(var(--gold)/0.3)',
                  color: 'hsl(var(--navy-deep))',
                  borderRadius: '2px',
                  fontFamily: 'var(--font-sans)',
                }}>
                {hasAnalyzed ? 'Update recommendations' : 'Find my aircraft'}
                <ChevronRight className="inline w-4 h-4 ml-1" />
              </button>

            </div>

            {/* Live stats strip */}
            <div className="shrink-0">
              <LiveStats profile={profile} summary={summary} />
            </div>
          </div>

          {/* RIGHT PANEL — 60% — Mission Map */}
          <div className="w-full lg:w-[60%] relative" style={{ minHeight: '400px' }}>
            <MissionMap
              homeCity={profile.homeCity}
              destinations={profile.destinations.map((d) => d.city)}
              onSelectCity={(city) => {
                if (!profile.destinations.some((d) => d.city.id === city.id)) {
                  addDestination(city);
                }
              }}
            />
          </div>
        </div>

        {/* ── Results ──────────────────────────────────────────────────── */}
        <AnimatePresence>
          {hasAnalyzed && summary && (
            <motion.section
              ref={resultsRef}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="py-12 bg-white"
            >
              <div className="max-w-5xl mx-auto px-6 space-y-10">

                {comparison.length > 0 && (
                  <section className="rounded border border-[hsl(var(--gold))] p-4" aria-label="Selected mission comparisons">
                    <Link className="house-link" to={comparePath(comparison)}>Compare {comparison.length} selected aircraft</Link>
                    <ul className="grid gap-2 text-sm md:grid-cols-2">
                      {recommendations.filter(item => item.showroomId && comparison.includes(item.showroomId)).map(item => (
                        <li key={item.id}>{item.fullName} · {item.missionCoveragePct}% range and seat screening coverage · {item.annualFlightHours} estimated hours per year</li>
                      ))}
                    </ul>
                  </section>
                )}
                {/* Profile summary */}
                <div>
                  <h2 className="text-2xl font-normal text-[hsl(var(--navy))] mb-6" style={{ fontFamily: 'var(--font-heading)' }}>
                    Travel profile summary
                  </h2>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                    {[
                      { label: 'Longest route', value: `${summary.longestRouteNm.toLocaleString()} NM`, sub: summary.longestRouteCityName, icon: Ruler },
                      { label: 'Screening range', value: `${summary.screeningRangeNm.toLocaleString()} NM`, sub: `+${profile.screeningMarginPct}% screening margin`, icon: Plane },
                      { label: 'Annual flight hours', value: `~${summary.totalAnnualHours} hrs`, sub: `${summary.totalAnnualTrips} round trips`, icon: Clock },
                      { label: 'Max passengers', value: `${summary.maxPassengers}`, sub: 'across all routes', icon: Users },
                    ].map(({ label, value, sub, icon: Icon }) => (
                      <div key={label} className="bg-[hsl(var(--ivory))] rounded p-4 border border-[hsl(var(--border))]">
                        <Icon className="w-4 h-4 text-[hsl(var(--gold))] mb-2" />
                        <div className="text-xl font-semibold text-[hsl(var(--navy))]">{value}</div>
                        <div className="text-xs text-[hsl(var(--muted-foreground))] mt-0.5">{label}</div>
                        <div className="text-xs text-[hsl(var(--muted-foreground))] mt-0.5 italic">{sub}</div>
                      </div>
                    ))}
                  </div>

                  {/* Route table */}
                  <ul aria-label="Route breakdown" className="grid gap-2 lg:hidden">
                    {summary.routes.map((route) => (
                      <li key={route.destinationId} className="rounded border border-[hsl(var(--border))] bg-[hsl(var(--ivory))] p-4">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                          <h3 className="font-medium text-[hsl(var(--navy))]">{route.cityName}</h3>
                          {route.charterCandidate && <span className="text-xs text-[hsl(var(--muted-foreground))]">Charter candidate</span>}
                        </div>
                        <dl className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
                          {[
                            ['Distance', `${route.distanceNm.toLocaleString()} NM`],
                            [`With ${profile.screeningMarginPct}% margin`, `${route.distanceWithMarginNm.toLocaleString()} NM`],
                            ['Round trips per year', route.annualTrips],
                            ['Passengers', route.passengers],
                            ['Est. hours per year', route.annualHours],
                          ].map(([label, value]) => (
                            <div key={label}>
                              <dt className="text-[hsl(var(--muted-foreground))]">{label}</dt>
                              <dd className="mt-0.5 text-sm font-medium tabular-nums text-[hsl(var(--navy))]">{value}</dd>
                            </div>
                          ))}
                        </dl>
                      </li>
                    ))}
                  </ul>
                  <div className="hidden overflow-x-auto lg:block">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-[hsl(var(--border))]">
                          {['Destination', 'Distance', `+${profile.screeningMarginPct}% margin`, 'Round trips/yr', 'Pax', 'Est. hrs/yr'].map((h) => (
                            <th key={h} className={`py-2 ${h === 'Destination' ? 'text-left pr-4' : 'text-right pr-4'} text-xs font-medium text-[hsl(var(--muted-foreground))] uppercase tracking-wide`}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {summary.routes.map((route) => (
                          <tr key={route.destinationId} className="border-b border-[hsl(var(--border))] last:border-0">
                            <td className="py-2.5 pr-4 font-medium text-[hsl(var(--navy))]">
                              {route.cityName}
                              {route.charterCandidate && (
                                <span className="ml-2 text-xs text-[hsl(var(--gold))] border border-[hsl(var(--gold))] rounded px-1">Charter</span>
                              )}
                            </td>
                            <td className="py-2.5 pr-4 text-right text-[hsl(var(--muted-foreground))]">{route.distanceNm.toLocaleString()} NM</td>
                            <td className="py-2.5 pr-4 text-right text-[hsl(var(--muted-foreground))]">{route.distanceWithMarginNm.toLocaleString()} NM</td>
                            <td className="py-2.5 pr-4 text-right">{route.annualTrips}</td>
                            <td className="py-2.5 pr-4 text-right">{route.passengers}</td>
                            <td className="py-2.5 text-right">{route.annualHours}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="text-xs text-[hsl(var(--muted-foreground))] mt-2 flex items-start gap-1.5">
                    <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                    Distances are great-circle between city centers. Annual hours estimated at 400 ktas average cruise speed plus 0.5 hr overhead per leg.
                  </p>
                </div>

                {/* Recommendations */}
                <div>
                  <h2 className="text-2xl font-normal text-[hsl(var(--navy))] mb-2" style={{ fontFamily: 'var(--font-heading)' }}>
                    Aircraft recommendations
                  </h2>
                  <p className="text-sm text-[hsl(var(--muted-foreground))] mb-6">
                    Screening {SHOWROOM_AIRCRAFT.length} aircraft against your profile. Screening range: {summary.screeningRangeNm.toLocaleString()} NM (longest route + {profile.screeningMarginPct}% margin).
                  </p>

                  <div className="space-y-4">
                    {recommendations.filter((r) => r.overallFit !== 'insufficient').map((rec) => (
                      <motion.div
                        key={rec.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="border border-[hsl(var(--border))] rounded overflow-hidden hover:border-[hsl(var(--navy))] transition-colors"
                        data-recommendation={rec.id}
                      >
                        {rec.showroomId && (
                          <div className="relative aspect-[21/9] bg-[hsl(var(--navy-deep))]">
                            {(() => {
                              const model = SHOWROOM_AIRCRAFT.find((entry) => entry.id === rec.showroomId);
                              return model ? <AircraftExteriorMedia aircraft={model} width={960} height={411} /> : null;
                            })()}
                          </div>
                        )}
                        <div className="p-5">
                        <div className="flex flex-wrap items-start justify-between gap-4 mb-3">
                          <div>
                            <div className="flex items-center gap-3 mb-1">
                              <h3 className="font-semibold text-[hsl(var(--navy))]">{rec.fullName}</h3>
                              <FitBadge fit={rec.overallFit} />
                            </div>
                            <div className="flex flex-wrap gap-3 text-xs text-[hsl(var(--muted-foreground))]">
                              <span className="flex items-center gap-1"><Plane className="w-3 h-3" />{rec.cabinClass}</span>
                              <span className="flex items-center gap-1"><Ruler className="w-3 h-3" />{rec.maxRangeNm.toLocaleString()} NM range</span>
                              <span className="flex items-center gap-1"><Users className="w-3 h-3" />Up to {rec.maxSeats} passengers</span>
                              <span className="flex items-center gap-1"><BarChart2 className="w-3 h-3" />{rec.cabinHeightIn}" cabin height</span>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className={`text-lg font-semibold ${rec.servedTrips === summary.totalAnnualTrips ? 'text-emerald-600' : rec.missionCoveragePct >= 80 ? 'text-amber-600' : 'text-red-500'}`}>
                              {rec.missionCoveragePct}%
                            </div>
                            <div className="text-xs text-[hsl(var(--muted-foreground))]">trip coverage</div>
                          </div>
                        </div>

                        {rec.fitNotes.length > 0 && (
                          <div className="mb-3 space-y-1">
                            {rec.fitNotes.map((note, i) => (
                              <div key={i} className="flex items-center gap-1.5 text-xs text-amber-700">
                                <Info className="w-3 h-3 shrink-0" />{note}
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="flex flex-wrap gap-2">
                          {rec.showroomId && (
                            <>
                              <Link to={aircraftPath(rec.showroomId)}
                                state={{ missionAircraftId: rec.showroomId, missionAnnualHours: rec.annualFlightHours, missionOrigin: profile.homeCity ? formatCity(profile.homeCity) : undefined }}
                                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border border-[hsl(var(--navy))] text-[hsl(var(--navy))] hover:bg-[hsl(var(--navy))] hover:text-white transition-colors">
                                <Star className="w-3 h-3" />Explore Aircraft
                              </Link>
                              <Link to={ownershipPath(rec.showroomId)}
                                state={{ missionAircraftId: rec.showroomId, missionAnnualHours: rec.annualFlightHours, missionOrigin: profile.homeCity ? formatCity(profile.homeCity) : undefined }}
                                className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded border border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))] hover:border-[hsl(var(--navy))] transition-colors">
                                <BarChart2 className="w-3 h-3" />Ownership Costs
                              </Link>
                              <button type="button" aria-pressed={comparison.includes(rec.showroomId)}
                                disabled={comparison.length === 4 && !comparison.includes(rec.showroomId)}
                                className="rounded border border-current px-3 py-1.5 text-xs aria-pressed:bg-[hsl(var(--navy))] aria-pressed:text-white disabled:opacity-50"
                                onClick={() => {
                                  const id = rec.showroomId!;
                                  setComparison(selected => selected.includes(id) ? selected.filter(value => value !== id) : [...selected, id].slice(0, 4));
                                }}>Compare aircraft</button>
                              <Link to={charterPath(rec.showroomId)}
                                className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded border border-[hsl(var(--border))] text-[hsl(var(--muted-foreground))] hover:border-[hsl(var(--navy))] transition-colors">
                                <CheckCircle className="w-3 h-3" />Charter Economics
                              </Link>
                            </>
                          )}
                        </div>
                        </div>
                      </motion.div>
                    ))}

                    {recommendations.filter((r) => r.overallFit !== 'insufficient').length === 0 && (
                      <div className="text-center py-10 border border-dashed border-[hsl(var(--border))] rounded">
                        <p className="text-[hsl(var(--navy))] font-medium mb-2">{mission_studio.noMatchHeading}</p>
                        <p className="text-sm text-[hsl(var(--muted-foreground))]">{mission_studio.noMatchBody}</p>
                      </div>
                    )}

                    {recommendations.filter((r) => r.overallFit === 'insufficient').length > 0 && (
                      <details className="border border-[hsl(var(--border))] rounded p-4">
                        <summary className="text-sm text-[hsl(var(--muted-foreground))] cursor-pointer">
                          {recommendations.filter((r) => r.overallFit === 'insufficient').length} aircraft with insufficient range, capacity, or budget
                        </summary>
                        <div className="mt-3 space-y-2">
                          {recommendations.filter((r) => r.overallFit === 'insufficient').map((rec) => (
                            <div key={rec.id} className="flex items-center justify-between px-4 py-2.5 border border-[hsl(var(--border))] rounded opacity-60 text-sm">
                              <span className="font-medium text-[hsl(var(--navy))]">{rec.fullName}</span>
                              <span className="text-xs text-[hsl(var(--muted-foreground))]">{rec.fitNotes[0]}</span>
                            </div>
                          ))}
                        </div>
                      </details>
                    )}
                  </div>
                </div>

                {/* Next steps */}
                <div className="bg-[hsl(var(--navy))] text-white rounded-lg p-8">
                  <h3 className="text-xl font-normal mb-3" style={{ fontFamily: 'var(--font-heading)' }}>
                    Ready to go deeper?
                  </h3>
                  <p className="text-white/70 text-sm mb-6">
                    Explore aircraft in the Virtual Showroom, run ownership economics in the Ownership Intelligence calculator, or speak with an Altivelor advisor.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <Link to="/virtual-showroom" className="flex items-center gap-2 px-4 py-2.5 bg-[hsl(var(--gold))] text-[hsl(var(--accent-foreground))] rounded text-sm font-medium hover:opacity-90 transition-opacity">
                      Virtual Showroom <ArrowRight className="w-4 h-4" />
                    </Link>
                    <Link to="/ownership-intelligence" className="flex items-center gap-2 px-4 py-2.5 border border-white/30 text-white rounded text-sm hover:border-white transition-colors">
                      Ownership Calculator
                    </Link>
                    <Link to="/aircraft-exchange" className="flex items-center gap-2 px-4 py-2.5 border border-white/30 text-white rounded text-sm hover:border-white transition-colors">
                      Aircraft Exchange
                    </Link>
                  </div>
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </main>
    </>
  );
}

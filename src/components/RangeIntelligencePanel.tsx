/**
 * RangeIntelligencePanel — Altivelor original.
 * CTO Directive 021 §3: destination screening table, travel frequency,
 * passenger requirements, and direct connection to Mission Studio /
 * Ownership Intelligence.
 *
 * Designed for the King Air 260/360/360ER comparison use case but works
 * for any set of 1–4 aircraft.
 *
 * DISCLOSURE: All range figures are published manufacturer maximums under
 * ferry or max-fuel assumptions. Operational range with typical passenger
 * payload, weather, and NBAA IFR reserves will be materially lower.
 * The 10% screening margin is a planning buffer, not a flight-planning
 * reserve or a guarantee of nonstop capability.
 */

import { useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router';
import { Check, X, Minus, ArrowRight, Info, Users, Calendar, AlertTriangle } from 'lucide-react';
import { CITIES, type City } from '@/lib/city-database';
import type { ShowroomAircraft } from '@/lib/showroom-data';

// ── Haversine (nm) ────────────────────────────────────────────────────────────
function haversineNm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 3440.065;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ── Flight duration estimate ──────────────────────────────────────────────────
function estimateFlightHours(distNm: number, cruiseKtas: number): number {
  return distNm / cruiseKtas + 0.5; // 30 min overhead
}

function fmtDuration(hours: number): string {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

// ── Curated destination list ──────────────────────────────────────────────────
// These are the illustrative destinations from the CTO's sketch plus a broader
// set covering short-haul, transcontinental, transatlantic, and ultra-long.
const CURATED_DESTINATIONS: { id: string; label: string; region: string }[] = [
  { id: 'miami-fl',         label: 'Miami',          region: 'Southeast US' },
  { id: 'new-york-ny',      label: 'New York',       region: 'Northeast US' },
  { id: 'chicago-il',       label: 'Chicago',        region: 'Midwest US' },
  { id: 'denver-co',        label: 'Denver',         region: 'Mountain West' },
  { id: 'los-angeles-ca',   label: 'Los Angeles',    region: 'West Coast' },
  { id: 'seattle-wa',       label: 'Seattle',        region: 'Pacific NW' },
  { id: 'vancouver-bc',     label: 'Vancouver',      region: 'Canada' },
  { id: 'anchorage-ak',     label: 'Anchorage',      region: 'Alaska' },
  { id: 'mexico-city',      label: 'Mexico City',    region: 'Mexico' },
  { id: 'bogota',           label: 'Bogotá',         region: 'South America' },
  { id: 'london',           label: 'London',         region: 'Europe' },
  { id: 'paris',            label: 'Paris',          region: 'Europe' },
  { id: 'dubai',            label: 'Dubai',          region: 'Middle East' },
  { id: 'singapore',        label: 'Singapore',      region: 'Asia Pacific' },
  { id: 'tokyo',            label: 'Tokyo',          region: 'Asia Pacific' },
  { id: 'sydney',           label: 'Sydney',         region: 'Asia Pacific' },
];

// ── Frequency options ─────────────────────────────────────────────────────────
const FREQUENCY_OPTIONS = [
  { value: 1,  label: '1×/month' },
  { value: 2,  label: '2×/month' },
  { value: 4,  label: '4×/month' },
  { value: 8,  label: '8×/month' },
  { value: 12, label: '12×/month' },
  { value: 20, label: '20×/month' },
];

// ── Reach status ──────────────────────────────────────────────────────────────
type ReachStatus = 'yes' | 'marginal' | 'no' | 'unknown';

function getReachStatus(distNm: number, maxRangeNm: number, marginPct: number): ReachStatus {
  const effective = maxRangeNm * (1 - marginPct / 100);
  const marginalThreshold = maxRangeNm * (1 - (marginPct + 10) / 100);
  if (distNm <= effective) return 'yes';
  if (distNm <= marginalThreshold + maxRangeNm * 0.05) return 'marginal';
  return 'no';
}

// ── Props ─────────────────────────────────────────────────────────────────────
interface RangeIntelligencePanelProps {
  aircraft: ShowroomAircraft;
  compareAircraft?: ShowroomAircraft[];
  initialCityId?: string;
  className?: string;
}

const MARGIN_DEFAULT = 10; // 10% screening margin per CTO spec

export default function RangeIntelligencePanel({
  aircraft,
  compareAircraft = [],
  initialCityId = 'nashville-tn',
  className = '',
}: RangeIntelligencePanelProps) {
  const navigate = useNavigate();

  const allAircraft = useMemo(
    () => [aircraft, ...compareAircraft].slice(0, 4),
    [aircraft, compareAircraft]
  );

  const [homeCity, setHomeCity] = useState<City>(
    CITIES.find((c) => c.id === initialCityId) ??
    CITIES.find((c) => c.id === 'new-york-ny') ??
    CITIES[1]
  );
  const [marginPct] = useState(MARGIN_DEFAULT);
  const [passengers, setPassengers] = useState(4);
  const [tripsPerMonth, setTripsPerMonth] = useState(4);
  const [showDuration, setShowDuration] = useState(false);
  const [unit, setUnit] = useState<'nm' | 'km'>('nm');

  // Resolve destination cities from CITIES database
  const destinations = useMemo(
    () =>
      CURATED_DESTINATIONS.map((dest) => {
        const city = CITIES.find((c) => c.id === dest.id);
        if (!city) return null;
        const distNm = haversineNm(homeCity.lat, homeCity.lon, city.lat, city.lon);
        return { ...dest, city, distNm };
      }).filter(Boolean) as (typeof CURATED_DESTINATIONS[0] & { city: City; distNm: number })[],
    [homeCity]
  );

  const fmtRange = useCallback(
    (nm: number) =>
      unit === 'km'
        ? `${Math.round(nm * 1.852).toLocaleString()} km`
        : `${nm.toLocaleString()} nm`,
    [unit]
  );

  // Annual utilization estimate
  const annualTrips = tripsPerMonth * 12;

  const handlePlanMission = useCallback(() => {
    const params = new URLSearchParams({
      homeCity: homeCity.id,
      aircraft: aircraft.id,
      passengers: String(passengers),
    });
    navigate(`/mission-studio?${params.toString()}`);
  }, [navigate, homeCity, aircraft.id, passengers]);

  const handleOwnership = useCallback(() => {
    navigate(`/ownership-intelligence?aircraft=${aircraft.id}&annualTrips=${annualTrips}`);
  }, [navigate, aircraft.id, annualTrips]);

  // Departure city quick-select (curated list of major hubs)
  const DEPARTURE_CITIES = useMemo(
    () =>
      [
        'nashville-tn', 'new-york-ny', 'los-angeles-ca', 'chicago-il',
        'miami-fl', 'dallas-tx', 'denver-co', 'seattle-wa',
        'london', 'dubai', 'singapore', 'sydney',
      ]
        .map((id) => CITIES.find((c) => c.id === id))
        .filter(Boolean) as City[],
    []
  );

  return (
    <div
      className={[
        'bg-[hsl(var(--navy-deep))] border border-[hsl(var(--gold)/0.2)]',
        className,
      ].join(' ')}
      style={{ borderRadius: '2px' }}
    >
      {/* ── Header ── */}
      <div className="px-6 pt-5 pb-4 border-b border-[hsl(var(--gold)/0.1)]">
        <p
          className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold)/0.6)] mb-1"
          style={{ fontFamily: 'var(--font-sans)' }}
        >
          Altivelor · Range Intelligence
        </p>
        <h3
          className="text-base font-normal text-[hsl(var(--ivory))]"
          style={{ fontFamily: 'var(--font-heading)' }}
        >
          How far can your aircraft take you?
        </h3>
      </div>

      {/* ── Controls row ── */}
      <div className="px-6 py-4 border-b border-[hsl(var(--gold)/0.1)] flex flex-wrap gap-6 items-start">

        {/* Departure city */}
        <div className="flex flex-col gap-1.5">
          <p
            className="text-[8px] tracking-[0.15em] uppercase text-[hsl(var(--gold)/0.6)]"
            style={{ fontFamily: 'var(--font-sans)' }}
          >
            Departure city
          </p>
          <div className="flex flex-wrap gap-1">
            {DEPARTURE_CITIES.map((city) => (
              <button
                key={city.id}
                onClick={() => setHomeCity(city)}
                className={[
                  'px-2.5 py-1 text-[8px] tracking-[0.08em] border transition-colors',
                  homeCity.id === city.id
                    ? 'bg-[hsl(var(--gold)/0.2)] border-[hsl(var(--gold)/0.6)] text-[hsl(var(--gold))]'
                    : 'border-[hsl(var(--gold)/0.2)] text-[hsl(var(--ivory)/0.5)] hover:text-[hsl(var(--ivory)/0.8)]',
                ].join(' ')}
                style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
              >
                {city.name}{city.state ? `, ${city.state}` : ''}
              </button>
            ))}
          </div>
        </div>

        {/* Passengers */}
        <div className="flex flex-col gap-1.5">
          <p
            className="text-[8px] tracking-[0.15em] uppercase text-[hsl(var(--gold)/0.6)]"
            style={{ fontFamily: 'var(--font-sans)' }}
          >
            Passengers
          </p>
          <div className="flex items-center gap-2">
            <Users className="w-3 h-3 text-[hsl(var(--gold)/0.5)]" />
            <div className="flex gap-1">
              {[1, 2, 4, 6, 8, 10, 12].map((n) => (
                <button
                  key={n}
                  onClick={() => setPassengers(n)}
                  className={[
                    'w-7 h-7 text-[8px] border transition-colors',
                    passengers === n
                      ? 'bg-[hsl(var(--gold)/0.2)] border-[hsl(var(--gold)/0.6)] text-[hsl(var(--gold))]'
                      : 'border-[hsl(var(--gold)/0.2)] text-[hsl(var(--ivory)/0.5)] hover:text-[hsl(var(--ivory)/0.8)]',
                  ].join(' ')}
                  style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Travel frequency */}
        <div className="flex flex-col gap-1.5">
          <p
            className="text-[8px] tracking-[0.15em] uppercase text-[hsl(var(--gold)/0.6)]"
            style={{ fontFamily: 'var(--font-sans)' }}
          >
            Travel frequency
          </p>
          <div className="flex items-center gap-2">
            <Calendar className="w-3 h-3 text-[hsl(var(--gold)/0.5)]" />
            <div className="flex gap-1">
              {FREQUENCY_OPTIONS.map(({ value, label }) => (
                <button
                  key={value}
                  onClick={() => setTripsPerMonth(value)}
                  className={[
                    'px-2.5 py-1 text-[8px] border transition-colors',
                    tripsPerMonth === value
                      ? 'bg-[hsl(var(--gold)/0.2)] border-[hsl(var(--gold)/0.6)] text-[hsl(var(--gold))]'
                      : 'border-[hsl(var(--gold)/0.2)] text-[hsl(var(--ivory)/0.5)] hover:text-[hsl(var(--ivory)/0.8)]',
                  ].join(' ')}
                  style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Unit + duration toggles */}
        <div className="flex flex-col gap-1.5 ml-auto">
          <p
            className="text-[8px] tracking-[0.15em] uppercase text-[hsl(var(--gold)/0.6)]"
            style={{ fontFamily: 'var(--font-sans)' }}
          >
            Display
          </p>
          <div className="flex gap-1">
            {(['nm', 'km'] as const).map((u) => (
              <button
                key={u}
                onClick={() => setUnit(u)}
                className={[
                  'px-2.5 py-1 text-[8px] tracking-[0.1em] uppercase border transition-colors',
                  unit === u
                    ? 'bg-[hsl(var(--gold)/0.2)] border-[hsl(var(--gold)/0.5)] text-[hsl(var(--gold))]'
                    : 'border-[hsl(var(--gold)/0.2)] text-[hsl(var(--ivory)/0.4)] hover:text-[hsl(var(--ivory)/0.7)]',
                ].join(' ')}
                style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
              >
                {u}
              </button>
            ))}
            <button
              onClick={() => setShowDuration((v) => !v)}
              className={[
                'px-2.5 py-1 text-[8px] tracking-[0.1em] uppercase border transition-colors',
                showDuration
                  ? 'bg-[hsl(var(--gold)/0.2)] border-[hsl(var(--gold)/0.5)] text-[hsl(var(--gold))]'
                  : 'border-[hsl(var(--gold)/0.2)] text-[hsl(var(--ivory)/0.4)] hover:text-[hsl(var(--ivory)/0.7)]',
              ].join(' ')}
              style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
            >
              Duration
            </button>
          </div>
        </div>
      </div>

      {/* ── Aircraft range summary ── */}
      <div className="px-6 py-4 border-b border-[hsl(var(--gold)/0.1)]">
        <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${allAircraft.length}, 1fr)` }}>
          {allAircraft.map((ac, i) => {
            const effectiveNm = Math.round(ac.maxRangeNm * (1 - marginPct / 100));
            const seatOk = passengers <= ac.maxSeats;
            return (
              <div
                key={ac.id}
                className={[
                  'p-3 border',
                  i === 0
                    ? 'border-[hsl(var(--gold)/0.4)] bg-[hsl(var(--gold)/0.05)]'
                    : 'border-[hsl(var(--gold)/0.15)] bg-[hsl(var(--navy)/0.3)]',
                ].join(' ')}
                style={{ borderRadius: '1px' }}
              >
                <p
                  className="text-[8px] tracking-[0.15em] uppercase text-[hsl(var(--gold)/0.6)] mb-1"
                  style={{ fontFamily: 'var(--font-sans)' }}
                >
                  {ac.manufacturer}
                </p>
                <p
                  className="text-sm font-normal text-[hsl(var(--ivory))] mb-2"
                  style={{ fontFamily: 'var(--font-heading)' }}
                >
                  {ac.model}
                </p>
                <p
                  className="text-lg font-normal text-[hsl(var(--gold))]"
                  style={{ fontFamily: 'var(--font-heading)' }}
                >
                  {fmtRange(effectiveNm)}
                </p>
                <p
                  className="text-[7.5px] text-[hsl(var(--ivory)/0.35)] mt-0.5"
                  style={{ fontFamily: 'var(--font-sans)' }}
                >
                  {fmtRange(ac.maxRangeNm)} published max · −{marginPct}% margin
                </p>
                {!seatOk && (
                  <div className="flex items-center gap-1 mt-2">
                    <AlertTriangle className="w-2.5 h-2.5 text-[hsl(var(--warning))]" />
                    <p
                      className="text-[7.5px] text-[hsl(var(--warning))]"
                      style={{ fontFamily: 'var(--font-sans)' }}
                    >
                      Max {ac.maxSeats} occupants
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Destination screening table ── */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[600px]">
          <thead>
            <tr className="border-b border-[hsl(var(--gold)/0.1)]">
              <th
                className="text-left px-6 py-3 text-[8px] tracking-[0.15em] uppercase text-[hsl(var(--gold)/0.6)] font-normal w-48"
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                Destination from {homeCity.name}
              </th>
              <th
                className="text-right px-4 py-3 text-[8px] tracking-[0.15em] uppercase text-[hsl(var(--gold)/0.6)] font-normal"
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                Distance
              </th>
              {allAircraft.map((ac) => (
                <th
                  key={ac.id}
                  className="text-center px-4 py-3 text-[8px] tracking-[0.15em] uppercase text-[hsl(var(--gold)/0.6)] font-normal"
                  style={{ fontFamily: 'var(--font-sans)' }}
                >
                  {ac.model}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {destinations.map((dest, di) => (
              <tr
                key={dest.id}
                className={[
                  'border-b border-[hsl(var(--gold)/0.06)] transition-colors hover:bg-[hsl(var(--gold)/0.04)]',
                  di % 2 === 0 ? '' : 'bg-[hsl(var(--navy)/0.2)]',
                ].join(' ')}
              >
                <td className="px-6 py-3">
                  <p
                    className="text-[11px] text-[hsl(var(--ivory)/0.9)]"
                    style={{ fontFamily: 'var(--font-sans)' }}
                  >
                    {dest.label}
                  </p>
                  <p
                    className="text-[8px] text-[hsl(var(--ivory)/0.35)]"
                    style={{ fontFamily: 'var(--font-sans)' }}
                  >
                    {dest.region}
                  </p>
                </td>
                <td className="px-4 py-3 text-right">
                  <p
                    className="text-[10px] text-[hsl(var(--ivory)/0.6)]"
                    style={{ fontFamily: 'var(--font-sans)' }}
                  >
                    {fmtRange(Math.round(dest.distNm))}
                  </p>
                </td>
                {allAircraft.map((ac) => {
                  const status = getReachStatus(dest.distNm, ac.maxRangeNm, marginPct);
                  const durationH = estimateFlightHours(dest.distNm, ac.maxCruiseSpeedKtas);
                  return (
                    <td key={ac.id} className="px-4 py-3 text-center">
                      <div className="flex flex-col items-center gap-0.5">
                        {status === 'yes' && (
                          <Check className="w-3.5 h-3.5 text-[hsl(var(--fit-ok-text))]" />
                        )}
                        {status === 'marginal' && (
                          <Minus className="w-3.5 h-3.5 text-[hsl(var(--warning))]" />
                        )}
                        {status === 'no' && (
                          <X className="w-3.5 h-3.5 text-[hsl(var(--fit-over-text))]" />
                        )}
                        {status === 'unknown' && (
                          <span className="text-[8px] text-[hsl(var(--ivory)/0.3)]">—</span>
                        )}
                        {showDuration && status === 'yes' && (
                          <span
                            className="text-[7px] text-[hsl(var(--ivory)/0.4)]"
                            style={{ fontFamily: 'var(--font-sans)' }}
                          >
                            ~{fmtDuration(durationH)}
                          </span>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ── Utilization summary ── */}
      <div className="px-6 py-4 border-t border-[hsl(var(--gold)/0.1)] bg-[hsl(var(--navy)/0.2)]">
        <div className="flex flex-wrap items-center gap-6">
          <div>
            <p
              className="text-[8px] tracking-[0.15em] uppercase text-[hsl(var(--gold)/0.5)] mb-1"
              style={{ fontFamily: 'var(--font-sans)' }}
            >
              Your travel profile
            </p>
            <p
              className="text-sm text-[hsl(var(--ivory)/0.8)]"
              style={{ fontFamily: 'var(--font-sans)' }}
            >
              {passengers} passenger{passengers !== 1 ? 's' : ''} · {tripsPerMonth}×/month · {annualTrips} trips/year
            </p>
          </div>
          <div className="flex gap-2 ml-auto flex-wrap">
            <button
              onClick={handlePlanMission}
              className="inline-flex items-center gap-2 px-4 py-2 text-[9px] tracking-[0.15em] uppercase border border-[hsl(var(--gold)/0.5)] text-[hsl(var(--gold))] hover:bg-[hsl(var(--gold)/0.1)] transition-colors"
              style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
            >
              Plan in Mission Studio
              <ArrowRight className="w-3 h-3" />
            </button>
            <button
              onClick={handleOwnership}
              className="inline-flex items-center gap-2 px-4 py-2 text-[9px] tracking-[0.15em] uppercase border border-[hsl(var(--navy-border)/0.4)] text-[hsl(var(--ivory)/0.5)] hover:text-[hsl(var(--ivory))] hover:border-[hsl(var(--navy-border)/0.7)] transition-colors"
              style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
            >
              Ownership Intelligence
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* ── Legend + disclosure ── */}
      <div className="px-6 pb-5 pt-3 border-t border-[hsl(var(--gold)/0.08)]">
        <div className="flex flex-wrap items-center gap-4 mb-3">
          <div className="flex items-center gap-1.5">
            <Check className="w-3 h-3 text-[hsl(var(--fit-ok-text))]" />
            <span className="text-[8px] text-[hsl(var(--ivory)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
              Within range (−{marginPct}% margin)
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Minus className="w-3 h-3 text-[hsl(var(--warning))]" />
            <span className="text-[8px] text-[hsl(var(--ivory)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
              Marginal — within published max, outside margin
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <X className="w-3 h-3 text-[hsl(var(--fit-over-text))]" />
            <span className="text-[8px] text-[hsl(var(--ivory)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
              Beyond published maximum range
            </span>
          </div>
        </div>
        <div
          className="flex items-start gap-2 p-3 bg-[hsl(var(--navy)/0.3)] border border-[hsl(var(--gold)/0.1)]"
          style={{ borderRadius: '1px' }}
        >
          <Info className="w-3 h-3 text-[hsl(var(--gold)/0.5)] flex-shrink-0 mt-0.5" />
          <p
            className="text-[8px] text-[hsl(var(--ivory)/0.4)] leading-relaxed"
            style={{ fontFamily: 'var(--font-sans)' }}
          >
            Range figures are published manufacturer maximums under ferry or max-fuel assumptions.
            The {marginPct}% screening margin is a planning buffer — not a flight-planning reserve or a
            guarantee of nonstop capability. Operational range with typical passenger payload, weather,
            and NBAA IFR fuel reserves will be materially lower. Flight duration estimates add 30 minutes
            for taxi, climb, and descent. Passenger capacity shown is maximum occupants including crew;
            typical passenger seating is lower. This tool is for preliminary city-pair screening only.
            Consult a qualified aviation professional for operational range calculations.
          </p>
        </div>
      </div>
    </div>
  );
}

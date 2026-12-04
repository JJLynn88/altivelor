/**
 * AltivelorCabinExperience — Directive 018
 *
 * Side-by-side luxury cabin experience:
 *   Left  — Photorealistic AI passenger inside aircraft cabin photography
 *   Right — Curved fuselage cross-section with dimensional annotations
 *
 * Rules (D018):
 * - Cabin height < 72 in → default seated; standing toggle suppressed.
 * - Passenger height > cabin height → seated only; standing toggle hidden.
 * - Never claim "fits comfortably" or guarantee seated comfort.
 * - All dimensions from OEM published specifications.
 * - AI passenger images clearly labeled illustrative.
 */

import { useState, useCallback } from 'react';
import { Maximize2, Minimize2, Info } from 'lucide-react';
import type { ShowroomAircraft } from '@/lib/showroom-data';
import { resolvePassengerScene, resolveCabinEnv } from '@/lib/aircraft-media-resolver';
import AircraftCabinCutaway from '@/components/AircraftCabinCutaway';

// ─── Constants ────────────────────────────────────────────────────────────────
export const MIN_HEIGHT_IN = 60;     // 5 ft 0 in
export const MAX_HEIGHT_IN = 80;     // 6 ft 8 in
export const DEFAULT_HEIGHT_IN = 70; // 5 ft 10 in

// ─── Types ────────────────────────────────────────────────────────────────────
type Gender = 'male' | 'female';
type Position = 'standing' | 'seated';
type UnitSystem = 'imperial' | 'metric';

// ─── Helpers ──────────────────────────────────────────────────────────────────
function inToFtIn(inches: number): string {
  const ft = Math.floor(inches / 12);
  const inn = Math.round(inches % 12);
  return inn === 0 ? `${ft} ft` : `${ft} ft ${inn} in`;
}

function inToCm(inches: number): string {
  return `${Math.round(inches * 2.54)} cm`;
}

function fmt(inches: number, unit: UnitSystem): string {
  return unit === 'imperial' ? inToFtIn(inches) : inToCm(inches);
}

// ─── Height presets ───────────────────────────────────────────────────────────
const HEIGHT_PRESETS = [64, 67, 70, 72, 74];

// ─── Main component ───────────────────────────────────────────────────────────
interface Props {
  aircraft: ShowroomAircraft;
  initialHeightIn?: number;
}

export default function AltivelorCabinExperience({ aircraft, initialHeightIn = DEFAULT_HEIGHT_IN }: Props) {
  const [heightIn, setHeightIn] = useState(initialHeightIn);
  const [gender, setGender] = useState<Gender>('female');
  const [unit, setUnit] = useState<UnitSystem>('imperial');
  const [fullscreen, setFullscreen] = useState(false);

  const cabinH = aircraft.cabinHeightIn;
  const canStand = heightIn <= cabinH;
  const showStandingToggle = cabinH >= 72 && canStand;

  const defaultPosition: Position = showStandingToggle ? 'standing' : 'seated';
  const [position, setPosition] = useState<Position>(defaultPosition);

  const effectivePosition: Position = (position === 'standing' && !canStand) ? 'seated' : position;

  const handleHeightChange = useCallback((val: number) => {
    setHeightIn(val);
    if (val > cabinH) setPosition('seated');
  }, [cabinH]);

  const clearanceIn = cabinH - heightIn;
  const isOverHeight = heightIn > cabinH;

  // ── Unified scene resolution (D019 P0/P1) ────────────────────────────────
  // Use the universal resolver. No inline URL construction, no composite fallback.
  // If no aircraft-specific unified scene exists → show MediaPending, not a
  // generic cabin from a different aircraft.
  const unifiedSceneSrc: string | null = resolvePassengerScene(aircraft, gender, effectivePosition);
  const cabinEnvSrc: string | null = resolveCabinEnv(aircraft);
  const hasUnifiedScene = unifiedSceneSrc != null;

  return (
    <div
      className={[
        'bg-[hsl(var(--navy))] border border-[hsl(var(--gold)/0.15)]',
        fullscreen ? 'fixed inset-0 z-50 overflow-auto' : 'relative',
      ].join(' ')}
      style={{ borderRadius: '2px' }}
    >
      {/* ── Header ── */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-[hsl(var(--gold)/0.12)]">
        <div className="flex items-center gap-3">
          <span className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold)/0.7)]" style={{ fontFamily: 'var(--font-sans)' }}>
            Cabin Experience
          </span>
          <span className="text-[9px] text-[hsl(var(--ivory)/0.3)]" style={{ fontFamily: 'var(--font-sans)' }}>
            {aircraft.fullName}
          </span>
        </div>
        <button
          onClick={() => setFullscreen((f) => !f)}
          className="text-[hsl(var(--ivory)/0.4)] hover:text-[hsl(var(--gold))] transition-colors"
          aria-label={fullscreen ? 'Exit fullscreen' : 'Fullscreen'}
        >
          {fullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      </div>

      {/* ── Controls ── */}
      <div className="flex flex-wrap items-center gap-3 px-5 py-3 border-b border-[hsl(var(--gold)/0.08)]">
        {/* Gender */}
        <div className="flex gap-1">
          {(['female', 'male'] as Gender[]).map((g) => (
            <button
              key={g}
              onClick={() => setGender(g)}
              className={[
                'px-3 py-1.5 text-[8px] tracking-[0.12em] uppercase transition-colors',
                gender === g
                  ? 'bg-[hsl(var(--gold))] text-[hsl(var(--navy))]'
                  : 'border border-[hsl(var(--gold)/0.3)] text-[hsl(var(--ivory)/0.5)] hover:text-[hsl(var(--gold))]',
              ].join(' ')}
              style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
            >
              {g === 'female' ? 'Female' : 'Male'}
            </button>
          ))}
        </div>

        {/* Standing / Seated — only when cabin ≥ 72 in and passenger fits */}
        {showStandingToggle && (
          <div className="flex gap-1">
            {(['standing', 'seated'] as Position[]).map((p) => (
              <button
                key={p}
                onClick={() => setPosition(p)}
                className={[
                  'px-3 py-1.5 text-[8px] tracking-[0.12em] uppercase transition-colors',
                  effectivePosition === p
                    ? 'bg-[hsl(var(--gold))] text-[hsl(var(--navy))]'
                    : 'border border-[hsl(var(--gold)/0.3)] text-[hsl(var(--ivory)/0.5)] hover:text-[hsl(var(--gold))]',
                ].join(' ')}
                style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
              >
                {p.charAt(0).toUpperCase() + p.slice(1)}
              </button>
            ))}
          </div>
        )}

        {/* Unit toggle */}
        <div className="flex gap-1 ml-auto">
          {(['imperial', 'metric'] as UnitSystem[]).map((u) => (
            <button
              key={u}
              onClick={() => setUnit(u)}
              className={[
                'px-3 py-1.5 text-[8px] tracking-[0.12em] uppercase transition-colors',
                unit === u
                  ? 'bg-[hsl(var(--gold))] text-[hsl(var(--navy))]'
                  : 'border border-[hsl(var(--gold)/0.3)] text-[hsl(var(--ivory)/0.5)] hover:text-[hsl(var(--gold))]',
              ].join(' ')}
              style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
            >
              {u === 'imperial' ? 'FT / IN' : 'CM'}
            </button>
          ))}
        </div>
      </div>

      {/* ── Main: side-by-side ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-0">

        {/* LEFT — Passenger experience scene */}
        <div className="relative overflow-hidden border-r border-[hsl(var(--gold)/0.08)]" style={{ minHeight: '380px' }}>

          {hasUnifiedScene ? (
            /* ── Unified scene: single photograph, passenger already in correct cabin ── */
            <>
              <img
                src={unifiedSceneSrc}
                alt={`${gender === 'female' ? 'Female' : 'Male'} passenger ${effectivePosition} in ${aircraft.fullName} cabin — illustrative`}
                className="absolute inset-0 w-full h-full object-cover object-center"
                loading="lazy"
              />
              {/* Subtle gradient at bottom for badge legibility only */}
              <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/50 to-transparent pointer-events-none" />
            </>
          ) : cabinEnvSrc ? (
            /* ── Cabin environment: empty cabin photo, no passenger composite ── */
            <>
              <img
                src={cabinEnvSrc}
                alt={`${aircraft.fullName} cabin interior — illustrative`}
                className="absolute inset-0 w-full h-full object-cover object-center"
                loading="lazy"
              />
              <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/50 to-transparent pointer-events-none" />
            </>
          ) : (
            /* ── No scene or env yet — show pending state, never a wrong aircraft ── */
            <div className="absolute inset-0 bg-[hsl(var(--navy-deep))] flex flex-col items-center justify-center gap-3">
              <p className="text-[9px] tracking-[0.2em] uppercase text-[hsl(var(--gold)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
                Cabin photography
              </p>
              <p className="text-[8px] text-[hsl(var(--ivory)/0.3)] text-center px-8" style={{ fontFamily: 'var(--font-sans)' }}>
                Aircraft-specific passenger experience pending
              </p>
            </div>
          )}

          {/* Height badge */}
          <div className="absolute top-4 left-4 pointer-events-none">
            <div className="bg-black/55 px-3 py-2" style={{ borderRadius: '1px' }}>
              <p className="text-[8px] tracking-[0.15em] uppercase text-[hsl(var(--gold)/0.8)] mb-0.5" style={{ fontFamily: 'var(--font-sans)' }}>
                Your height
              </p>
              <p className="text-lg font-normal text-[hsl(var(--ivory))]" style={{ fontFamily: 'var(--font-heading)' }}>
                {fmt(heightIn, unit)}
              </p>
            </div>
          </div>

          {/* Fit status badge */}
          <div className="absolute top-4 right-4 pointer-events-none">
            <div
              className={isOverHeight
                ? 'bg-[hsl(var(--fit-over-bg)/0.85)] border border-[hsl(var(--fit-over-border)/0.4)] px-3 py-2'
                : 'bg-[hsl(var(--fit-ok-bg)/0.85)] border border-[hsl(var(--fit-ok-border)/0.4)] px-3 py-2'}
              style={{ borderRadius: '1px' }}
            >
              <p
                className={isOverHeight
                  ? 'text-[8px] tracking-[0.12em] uppercase text-[hsl(var(--fit-over-text))]'
                  : 'text-[8px] tracking-[0.12em] uppercase text-[hsl(var(--fit-ok-text))]'}
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                {isOverHeight
                  ? `${inToFtIn(Math.abs(clearanceIn))} over cabin height`
                  : effectivePosition === 'standing'
                    ? `${inToFtIn(clearanceIn)} standing clearance`
                    : 'Seated cabin'}
              </p>
            </div>
          </div>

          {/* Illustrative label */}
          <div className="absolute bottom-3 left-0 right-0 flex justify-center pointer-events-none">
            <p className="text-[7px] text-[hsl(var(--ivory)/0.3)] flex items-center gap-1" style={{ fontFamily: 'var(--font-sans)' }}>
              <Info className="w-2.5 h-2.5" />
              Passenger visualization is AI-generated — illustrative only
            </p>
          </div>
        </div>

        {/* RIGHT — Cross-section + controls */}
        <div className="flex flex-col">
          {/* Cross-section diagram */}
          <div className="flex-1 flex items-center justify-center p-4 bg-[hsl(var(--navy-deep)/0.5)]">
            <AircraftCabinCutaway
              aircraft={aircraft}
              passengerHeightIn={heightIn}
              gender={gender}
              position={effectivePosition}
              unit={unit}
              instanceId={`ace-${aircraft.id}`}
            />
          </div>

          {/* Height selector */}
          <div className="px-5 py-4 border-t border-[hsl(var(--gold)/0.1)]">
            <div className="flex items-center justify-between mb-3">
              <p className="text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--ivory)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
                Your height
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleHeightChange(Math.max(MIN_HEIGHT_IN, heightIn - 1))}
                  className="w-6 h-6 flex items-center justify-center border border-[hsl(var(--gold)/0.3)] text-[hsl(var(--ivory)/0.6)] hover:border-[hsl(var(--gold))] hover:text-[hsl(var(--gold))] transition-colors text-sm"
                  style={{ borderRadius: '1px' }}
                  aria-label="Decrease height"
                >
                  −
                </button>
                <span className="text-base font-normal text-[hsl(var(--ivory))] min-w-[80px] text-center tabular-nums" style={{ fontFamily: 'var(--font-heading)' }}>
                  {fmt(heightIn, unit)}
                </span>
                <button
                  onClick={() => handleHeightChange(Math.min(MAX_HEIGHT_IN, heightIn + 1))}
                  className="w-6 h-6 flex items-center justify-center border border-[hsl(var(--gold)/0.3)] text-[hsl(var(--ivory)/0.6)] hover:border-[hsl(var(--gold))] hover:text-[hsl(var(--gold))] transition-colors text-sm"
                  style={{ borderRadius: '1px' }}
                  aria-label="Increase height"
                >
                  +
                </button>
              </div>
            </div>

            <input
              type="range"
              min={MIN_HEIGHT_IN}
              max={MAX_HEIGHT_IN}
              value={heightIn}
              onChange={(e) => handleHeightChange(Number(e.target.value))}
              className="w-full accent-[hsl(var(--gold))]"
              aria-label="Passenger height"
            />

            <div className="flex gap-1.5 mt-3 flex-wrap">
              {HEIGHT_PRESETS.map((h) => (
                <button
                  key={h}
                  onClick={() => handleHeightChange(h)}
                  className={[
                    'px-2.5 py-1 text-[8px] tracking-[0.1em] uppercase transition-colors',
                    heightIn === h
                      ? 'bg-[hsl(var(--gold))] text-[hsl(var(--navy))]'
                      : 'border border-[hsl(var(--gold)/0.25)] text-[hsl(var(--ivory)/0.45)] hover:text-[hsl(var(--gold))]',
                  ].join(' ')}
                  style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                >
                  {inToFtIn(h)}
                </button>
              ))}
            </div>
          </div>

          {/* Key dimensions */}
          <div className="px-5 py-4 border-t border-[hsl(var(--gold)/0.1)]">
            <p className="text-[8px] tracking-[0.2em] uppercase text-[hsl(var(--gold)/0.6)] mb-3" style={{ fontFamily: 'var(--font-sans)' }}>
              Key dimensions
            </p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
              {[
                { label: 'Cabin height', value: `${fmt(aircraft.cabinHeightIn, unit)} (${aircraft.cabinHeightIn} in)` },
                { label: 'Cabin width', value: `${fmt(aircraft.cabinWidthIn, unit)} (${aircraft.cabinWidthIn} in)` },
                { label: 'Cabin length', value: `${fmt(aircraft.cabinLengthIn, unit)} (${aircraft.cabinLengthIn} in)` },
                ...(aircraft.aisleHeightIn != null ? [{ label: 'Aisle height', value: `${fmt(aircraft.aisleHeightIn, unit)} (${aircraft.aisleHeightIn} in)` }] : []),
                ...(aircraft.aisleWidthIn != null ? [{ label: 'Aisle width', value: `${fmt(aircraft.aisleWidthIn, unit)} (${aircraft.aisleWidthIn} in)` }] : []),
                { label: 'Baggage volume', value: `${aircraft.baggageVolumeCuFt} cu ft` },
              ].map((row) => (
                <div key={row.label} className="flex flex-col gap-0.5">
                  <span className="text-[8px] text-[hsl(var(--ivory)/0.4)]" style={{ fontFamily: 'var(--font-sans)' }}>{row.label}</span>
                  <span className="text-[10px] text-[hsl(var(--ivory)/0.85)] tabular-nums" style={{ fontFamily: 'var(--font-sans)' }}>{row.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Seated cabin note */}
          {cabinH < 72 && (
            <div className="px-5 py-3 border-t border-[hsl(var(--gold)/0.1)] bg-[hsl(var(--navy-deep)/0.3)]">
              <p className="text-[8px] text-[hsl(var(--ivory)/0.4)] flex items-start gap-1.5" style={{ fontFamily: 'var(--font-sans)' }}>
                <Info className="w-3 h-3 flex-shrink-0 mt-0.5 text-[hsl(var(--gold)/0.5)]" />
                Seated cabin — {inToFtIn(cabinH)} cabin height does not permit standing. Passenger shown seated.
              </p>
            </div>
          )}

          {/* Dimension source */}
          <div className="px-5 py-3 border-t border-[hsl(var(--gold)/0.08)]">
            <p className="text-[7.5px] text-[hsl(var(--ivory)/0.25)]" style={{ fontFamily: 'var(--font-sans)' }}>
              {aircraft.dimensionNote ?? 'Cabin dimensions from manufacturer published specifications.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

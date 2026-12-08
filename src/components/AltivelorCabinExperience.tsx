import './cabin-profile.css';
import { useState, useCallback } from 'react';
import { Maximize2, Minimize2, Info } from 'lucide-react';
import type { ShowroomAircraft } from '@/lib/showroom-data';
import AircraftCabinCutaway from '@/components/AircraftCabinCutaway';
import cabinSpecs from '@/lib/flagship-cabin-specs.json';
import { MIN_HEIGHT_IN, MAX_HEIGHT_IN } from '@/lib/head-clearance';
import { FLAGSHIP_CABINS } from './FlagshipCabinPlate';

// ─── Constants ────────────────────────────────────────────────────────────────
export const DEFAULT_HEIGHT_IN = 70; // 5 ft 10 in

// ─── Types ────────────────────────────────────────────────────────────────────
type Gender = 'male' | 'female';
type Position = 'standing' | 'seated';
type UnitSystem = 'imperial' | 'metric';

// ─── Helpers ──────────────────────────────────────────────────────────────────
function inToFtIn(inches: number): string {
  const ft = Math.floor(inches / 12);
  const inn = Number((inches % 12).toFixed(2));
  if (ft === 0) return `${inn} in`;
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
  showGalleryLink?: boolean;
  selectedPlan?: {label: string; href: string};
}

export default function AltivelorCabinExperience({ aircraft, initialHeightIn = DEFAULT_HEIGHT_IN, showGalleryLink = true, selectedPlan }: Props) {
  const [heightIn, setHeightIn] = useState(initialHeightIn);
  const [gender, setGender] = useState<Gender>('male');
  const [unit, setUnit] = useState<UnitSystem>('imperial');
  const [fullscreen, setFullscreen] = useState(false);

  const cabinH = aircraft.cabinHeightIn;
  const canStand = heightIn <= cabinH;
  const showStandingToggle = cabinH >= 72 && canStand;

  const supportsOutsideStanding = FLAGSHIP_CABINS.has(aircraft.id);
  const source = cabinSpecs.models[aircraft.id as keyof typeof cabinSpecs.models]?.source;
  const defaultPosition: Position = 'seated';
  const [position, setPosition] = useState<Position>(defaultPosition);

  const effectivePosition: Position = (position === 'standing' && !canStand && !supportsOutsideStanding) ? 'seated' : position;

  const handleHeightChange = useCallback((val: number) => {
    setHeightIn(val);
    if (val > cabinH && !supportsOutsideStanding) setPosition('seated');
  }, [cabinH, supportsOutsideStanding]);

  const clearanceIn = cabinH - heightIn;
  const isOverHeight = heightIn > cabinH;

  return (
    <div
      className={[
        'bg-[hsl(var(--navy))] border border-[hsl(var(--gold)/0.15)]',
        fullscreen ? 'fixed inset-0 z-50 overflow-auto' : 'relative',
      ].join(' ')}
      style={{ borderRadius: '2px' }}
      onKeyDown={(event) => { if (fullscreen && event.key === 'Escape') setFullscreen(false); }}
    >
      <div className="cabin-experience-header">
        <div>
          <p className="cabin-kicker">{aircraft.manufacturer}</p>
          <h3>{aircraft.fullName}</h3>
        </div>
        <button type="button" onClick={() => setFullscreen(!fullscreen)} aria-label={fullscreen ? 'Exit fullscreen' : 'Fullscreen'}>
          {fullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
        </button>
      </div>
      {/* ── Main: side-by-side ── */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-0">

        <div className="min-w-0 flex flex-col">
          <div className="cabin-view-switch">
            <span>Passenger scale</span>
            {selectedPlan && <a href={selectedPlan.href} onClick={() => setFullscreen(false)}>{selectedPlan.label} floor plan ↓</a>}
            {showGalleryLink && <a href="#cabin-interior-gallery" onClick={() => setFullscreen(false)}>Interior view ↓</a>}
          </div>
        <div className="cabin-profile-stage relative flex min-h-[340px] items-center justify-center border-b border-[hsl(var(--gold)/0.12)] px-4 pb-8 pt-16 lg:border-b-0 lg:border-r">
          <AircraftCabinCutaway
            aircraft={aircraft}
            passengerHeightIn={heightIn}
            gender={gender}
            position={effectivePosition}
            unit={unit}
          />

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
          <div className="absolute top-4 right-4 max-w-[55%] text-right pointer-events-none">
            <div
              className={isOverHeight && effectivePosition === 'standing'
                ? 'bg-[hsl(var(--fit-over-bg)/0.85)] border border-[hsl(var(--fit-over-border)/0.4)] px-3 py-2'
                : 'bg-[hsl(var(--fit-ok-bg)/0.85)] border border-[hsl(var(--fit-ok-border)/0.4)] px-3 py-2'}
              style={{ borderRadius: '1px' }}
            >
              <p
                aria-live="polite"
                className={isOverHeight && effectivePosition === 'standing'
                  ? 'text-[8px] tracking-[0.12em] uppercase text-[hsl(var(--fit-over-text))]'
                  : 'text-[8px] tracking-[0.12em] uppercase text-[hsl(var(--fit-ok-text))]'}
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                {effectivePosition === 'seated'
                  ? (aircraft.id === 'piper-m600' ? 'Illustrative seated pose' : 'Seated scale reference')
                  : isOverHeight
                  ? `${fmt(Math.abs(clearanceIn), unit)} over cabin height`
                  : `${fmt(clearanceIn, unit)} centerline difference`}
              </p>
            </div>
          </div>

          {/* Illustrative label */}
          <div className="absolute bottom-3 left-0 right-0 flex justify-center pointer-events-none">
            <p className="text-[10px] text-[hsl(var(--ivory)/0.67)] flex items-center gap-1" style={{ fontFamily: 'var(--font-sans)' }}>
              <Info className="w-2.5 h-2.5" />
              Illustrative cabin with generated passenger imagery
            </p>
          </div>
        </div>

        </div>

        {/* RIGHT — Cross-section + controls */}
        <div className="flex flex-col">
      {/* ── Controls ── */}
      <div className="flex flex-wrap items-center gap-3 px-5 py-3 border-b border-[hsl(var(--gold)/0.08)]">
        {/* Gender */}
        <div className="flex gap-1">
          {(['female', 'male'] as Gender[]).map((g) => (
            <button
              key={g}
              onClick={() => setGender(g)}
              aria-pressed={gender === g}
              className={[
                'min-h-9 px-3 py-1.5 text-[10px] tracking-[0.12em] uppercase transition-colors',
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

        {/* Standing outside remains available for the calibrated flagship plates. */}
        {(showStandingToggle || supportsOutsideStanding) && (
          <div className="flex gap-1">
            {(['standing', 'seated'] as Position[]).map((p) => (
              <button
                key={p}
                onClick={() => setPosition(p)}
                aria-pressed={effectivePosition === p}
                className={[
                  'min-h-9 px-3 py-1.5 text-[10px] tracking-[0.12em] uppercase transition-colors',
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
              aria-pressed={unit === u}
              className={[
                'min-h-9 px-3 py-1.5 text-[10px] tracking-[0.12em] uppercase transition-colors',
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

          {/* Height selector */}
          <div className="px-5 py-4 border-t border-[hsl(var(--gold)/0.1)]">
            <div className="flex items-center justify-between mb-3">
              <p className="text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--ivory)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
                Your height
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleHeightChange(Math.max(MIN_HEIGHT_IN, heightIn - 1))}
                  className="size-9 flex items-center justify-center border border-[hsl(var(--gold)/0.3)] text-[hsl(var(--ivory)/0.6)] hover:border-[hsl(var(--gold))] hover:text-[hsl(var(--gold))] transition-colors text-sm"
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
                  className="size-9 flex items-center justify-center border border-[hsl(var(--gold)/0.3)] text-[hsl(var(--ivory)/0.6)] hover:border-[hsl(var(--gold))] hover:text-[hsl(var(--gold))] transition-colors text-sm"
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
              aria-valuetext={fmt(heightIn, unit)}
            />

            <div className="flex gap-1.5 mt-3 flex-wrap">
              {HEIGHT_PRESETS.map((h) => (
                <button
                  key={h}
                  aria-pressed={heightIn === h}
                  onClick={() => handleHeightChange(h)}
                  className={[
                    'min-h-9 px-2.5 py-1 text-[10px] tracking-[0.1em] uppercase transition-colors',
                    heightIn === h
                      ? 'bg-[hsl(var(--gold))] text-[hsl(var(--navy))]'
                      : 'border border-[hsl(var(--gold)/0.25)] text-[hsl(var(--ivory)/0.45)] hover:text-[hsl(var(--gold))]',
                  ].join(' ')}
                  style={{ fontFamily: 'var(--font-sans)', borderRadius: '1px' }}
                >
                  {fmt(h, unit)}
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
                { label: 'Cabin height', value: `${fmt(aircraft.cabinHeightIn, unit)}` },
                { label: 'Cabin width', value: `${fmt(aircraft.cabinWidthIn, unit)}` },
                { label: 'Cabin length', value: `${fmt(aircraft.cabinLengthIn, unit)}` },
                { label: 'Baggage volume', value: aircraft.baggageVolumeCuFt === null ? 'Not published' : unit === 'metric' ? `${(aircraft.baggageVolumeCuFt * 0.028316846592).toFixed(2)} m³` : `${aircraft.baggageVolumeCuFt} cu ft` },
              ].map((row) => (
                <div key={row.label} className="flex flex-col gap-0.5">
                  <span className="text-[11px] text-[hsl(var(--ivory)/0.65)]" style={{ fontFamily: 'var(--font-sans)' }}>{row.label}</span>
                  <span className="text-sm text-[hsl(var(--ivory)/0.9)] tabular-nums" style={{ fontFamily: 'var(--font-sans)' }}>{row.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Seated cabin note */}
          {(effectivePosition === 'seated' || isOverHeight) && (
            <div className="px-5 py-3 border-t border-[hsl(var(--gold)/0.1)] bg-[hsl(var(--navy-deep)/0.3)]">
              <p className="text-[11px] text-[hsl(var(--ivory)/0.65)] flex items-start gap-1.5" style={{ fontFamily: 'var(--font-sans)' }}>
                <Info className="w-3 h-3 flex-shrink-0 mt-0.5 text-[hsl(var(--gold)/0.5)]" />
                {effectivePosition === 'standing' ? 'Standing passenger shown beside the cabin at the same scale.' : aircraft.id === 'piper-m600' ? 'The seated pose illustrates the cabin arrangement. Select Standing to compare your height with the published cabin height.' : 'Installed seating and seated headroom vary by configuration.'}
              </p>
            </div>
          )}

          {/* Dimension source */}
          <div className="px-5 py-3 border-t border-[hsl(var(--gold)/0.08)]">
            <p className="text-[11px] text-[hsl(var(--ivory)/0.6)]" style={{ fontFamily: 'var(--font-sans)' }}>
              {source ? (
                <a className="underline underline-offset-4" href={source} target="_blank" rel="noreferrer">
                  Manufacturer cabin specifications
                </a>
              ) : (aircraft.dimensionNote ?? 'Cabin dimensions from manufacturer published specifications.')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

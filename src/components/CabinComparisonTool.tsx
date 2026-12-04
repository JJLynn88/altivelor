/**
 * CabinComparisonTool — D023C
 *
 * Side-by-side cabin comparison using the AircraftCabinCutaway component.
 * All aircraft drawn at the same physical scale so relative cabin sizes
 * are immediately apparent — a King Air 360 visibly smaller than a G700.
 *
 * Up to 3 aircraft compared simultaneously.
 * Shared passenger height, gender, and unit controls.
 */

import { useState } from 'react';
import { SHOWROOM_AIRCRAFT } from '@/lib/showroom-data';
import AircraftCabinCutaway, { type Gender, type UnitSystem } from '@/components/AircraftCabinCutaway';

// ─── Constants ────────────────────────────────────────────────────────────────
const MIN_HEIGHT_IN     = 60;
const MAX_HEIGHT_IN     = 80;
const DEFAULT_HEIGHT_IN = 70;

const DEFAULT_AIRCRAFT_IDS = ['king-air-360', 'citation-latitude', 'g700'];

// ─── Helpers ──────────────────────────────────────────────────────────────────
function inToFtIn(inches: number): string {
  const ft  = Math.floor(inches / 12);
  const inn = Math.round(inches % 12);
  return inn === 0 ? `${ft} ft` : `${ft} ft ${inn} in`;
}
function inToCm(inches: number): string {
  return `${Math.round(inches * 2.54)} cm`;
}
function fmt(inches: number, unit: UnitSystem): string {
  return unit === 'imperial' ? inToFtIn(inches) : inToCm(inches);
}

// ─── Main component ───────────────────────────────────────────────────────────
interface CabinComparisonToolProps {
  aircraftIds?: string[];
}

export default function CabinComparisonTool({ aircraftIds = DEFAULT_AIRCRAFT_IDS }: CabinComparisonToolProps) {
  const [personHeightIn, setPersonHeightIn] = useState(DEFAULT_HEIGHT_IN);
  const [gender, setGender]                 = useState<Gender>('male');
  const [unit, setUnit]                     = useState<UnitSystem>('imperial');

  const validIds = aircraftIds
    .filter((id) => SHOWROOM_AIRCRAFT.some((a) => a.id === id))
    .slice(0, 3);

  return (
    <div className="bg-[hsl(var(--navy))] border border-[hsl(var(--gold)/0.15)] p-5" style={{ borderRadius: '2px' }}>

      {/* ── Header ── */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-[9px] tracking-[0.15em] uppercase text-[hsl(var(--gold)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
            Altivelor
          </p>
          <p className="text-sm font-normal text-[hsl(var(--ivory))]" style={{ fontFamily: 'var(--font-heading)' }}>
            Cabin comparison
          </p>
        </div>
        {/* Unit toggle */}
        <div className="flex gap-1">
          {(['imperial', 'metric'] as UnitSystem[]).map((u) => (
            <button
              key={u}
              onClick={() => setUnit(u)}
              className={[
                'px-2.5 py-1 text-[9px] tracking-[0.08em] uppercase transition-colors',
                unit === u
                  ? 'text-[hsl(var(--ivory)/0.85)] border-b border-[hsl(var(--gold)/0.5)]'
                  : 'text-[hsl(var(--ivory)/0.3)] hover:text-[hsl(var(--ivory)/0.5)]',
              ].join(' ')}
              style={{ fontFamily: 'var(--font-sans)' }}
            >
              {u === 'imperial' ? 'Feet / inches' : 'Centimeters'}
            </button>
          ))}
        </div>
      </div>

      {/* ── Controls ── */}
      <div className="flex flex-wrap items-center gap-4 mb-5">

        {/* Height slider */}
        <div className="flex-1 min-w-[180px]">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] text-[hsl(var(--ivory)/0.5)]" style={{ fontFamily: 'var(--font-sans)' }}>
              Your height
            </span>
            <span className="text-sm font-medium text-[hsl(var(--ivory))]" style={{ fontFamily: 'var(--font-sans)' }}>
              {fmt(personHeightIn, unit)}
            </span>
          </div>
          <input
            type="range"
            min={MIN_HEIGHT_IN}
            max={MAX_HEIGHT_IN}
            value={personHeightIn}
            onChange={(e) => setPersonHeightIn(Number(e.target.value))}
            className="w-full accent-[hsl(var(--gold))]"
            aria-label="Your height"
          />
          <div className="flex justify-between mt-1">
            <span className="text-[8px] text-[hsl(var(--ivory)/0.25)]" style={{ fontFamily: 'var(--font-sans)' }}>5 ft</span>
            <span className="text-[8px] text-[hsl(var(--ivory)/0.25)]" style={{ fontFamily: 'var(--font-sans)' }}>
              {unit === 'imperial' ? "5'10\"" : '178 cm'}
            </span>
            <span className="text-[8px] text-[hsl(var(--ivory)/0.25)]" style={{ fontFamily: 'var(--font-sans)' }}>6 ft 8 in</span>
          </div>
        </div>

        {/* Gender toggle */}
        <div className="flex gap-1">
          {(['male', 'female'] as Gender[]).map((g) => (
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
              {g === 'male' ? 'Male' : 'Female'}
            </button>
          ))}
        </div>
      </div>

      {/* ── Aircraft columns ── */}
      <div className={`grid gap-6 ${validIds.length === 1 ? 'grid-cols-1' : validIds.length === 2 ? 'grid-cols-2' : 'grid-cols-1 md:grid-cols-3'}`}>
        {validIds.map((id) => {
          const aircraft = SHOWROOM_AIRCRAFT.find((a) => a.id === id);
          if (!aircraft) return null;

          const fits      = personHeightIn <= aircraft.cabinHeightIn;
          const clearance = aircraft.cabinHeightIn - personHeightIn;
          const position  = fits && aircraft.cabinHeightIn >= 72 ? 'standing' : 'seated';

          return (
            <div key={id} className="flex flex-col">
              {/* Aircraft name */}
              <p className="text-xs font-medium text-[hsl(var(--ivory)/0.85)] mb-2 text-center" style={{ fontFamily: 'var(--font-sans)' }}>
                {aircraft.model}
              </p>

              {/* Cutaway diagram */}
              <AircraftCabinCutaway
                aircraft={aircraft}
                passengerHeightIn={personHeightIn}
                gender={gender}
                position={position}
                unit={unit}
                instanceId={`cct-${id}`}
              />

              {/* Fit summary */}
              <div className="mt-2 text-center space-y-0.5">
                <p className="text-[10px] text-[hsl(var(--ivory)/0.45)]" style={{ fontFamily: 'var(--font-sans)' }}>
                  {fmt(aircraft.cabinWidthIn, unit)} wide · {fmt(aircraft.cabinHeightIn, unit)} high
                </p>
                <p
                  className={`text-[10px] font-medium ${fits ? 'text-[hsl(var(--success))]' : 'text-[hsl(var(--destructive))]'}`}
                  style={{ fontFamily: 'var(--font-sans)' }}
                >
                  {fits
                    ? `${fmt(clearance, unit)} standing clearance`
                    : `${fmt(Math.abs(clearance), unit)} over cabin height`}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Disclaimer ── */}
      <p className="mt-5 text-[8px] text-[hsl(var(--ivory)/0.2)] leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
        Diagrams are illustrative — not engineering drawings. Cabin dimensions from manufacturer documentation. Nominal standing clearance only; actual comfort depends on aircraft configuration and seat position.
      </p>
    </div>
  );
}

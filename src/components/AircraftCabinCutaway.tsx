import { PASSENGER_ART } from '@/lib/flagship-passenger-art';
import { useId } from 'react';
import FlagshipCabinPlate, { FLAGSHIP_CABINS } from './FlagshipCabinPlate';
/**
 * AircraftCabinCutaway — D023C
 *
 * Three-dimensional architectural cabin cross-section.
 * Renders a perspective cutaway of the aircraft fuselage with:
 *   - Curved fuselage walls with realistic depth and lighting
 *   - Executive leather club seats (two per side)
 *   - Oval windows with sky reflection
 *   - Hardwood-effect flooring
 *   - Overhead panel / ceiling with lighting strip
 *   - Photorealistic proportioned passenger figure (male or female)
 *   - Champagne-gold dimension annotations outside the fuselage
 *
 * Aircraft proportions are derived from documented OEM cabin dimensions.
 * Every aircraft gets its own fuselage shape — no shared geometry.
 *
 * Scale: 1 real inch = SCALE_PX SVG pixels.
 * All dimensions from manufacturer published specifications (showroom-data.ts).
 */

import type { ShowroomAircraft } from '@/lib/showroom-data';

// ─── Scale ────────────────────────────────────────────────────────────────────
const SCALE_PX = 2.8;

// ─── Types ────────────────────────────────────────────────────────────────────
export type Gender   = 'male' | 'female';
export type Position = 'standing' | 'seated';
export type UnitSystem = 'imperial' | 'metric';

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

// ─── Colour tokens ────────────────────────────────────────────────────────────
const C = {
  // Fuselage exterior
  fuseOuter:   '#0B1A24',
  fuseRim:     '#C5AD82',
  fuseRimDim:  'rgba(197,173,130,0.35)',

  // Cabin interior
  cabinWall:   '#1A2D3D',
  cabinWallLt: '#243D52',
  cabinCeil:   '#162535',
  cabinFloor:  '#1C1008',
  floorWood1:  '#2A1A0C',
  floorWood2:  '#1E1208',

  // Seats — dark cognac leather
  seatBase:    '#ab927a',
  seatLight:   '#eadbc5',
  seatDark:    '#796655',
  seatStitch:  'rgba(197,173,130,0.25)',
  seatMetal:   '#8A7A6A',

  // Window
  winFrame:    '#243040',
  winGlass:    '#0D2035',
  winReflect:  'rgba(120,180,240,0.18)',
  winSky:      'rgba(60,120,200,0.12)',

  // Overhead panel
  overheadBg:  '#111E2A',
  lightStrip:  'rgba(220,210,190,0.12)',

  // Dimension lines
  gold:        '#C5AD82',
  goldDim:     'rgba(197,173,130,0.45)',
  goldFaint:   'rgba(197,173,130,0.22)',

  // Passenger — male
  mSkin:       '#C8956C',
  mSkinDk:     '#9A6A45',
  mSuit:       '#1C2B3A',
  mSuitDk:     '#111E29',
  mShirt:      '#EDE9E3',
  mHair:       '#2C1A0E',
  mShoe:       '#0D0D0D',

  // Passenger — female
  fSkin:       '#C8956C',
  fSkinDk:     '#9A6A45',
  fSuit:       '#2A2535',
  fSuitDk:     '#1A1520',
  fShirt:      '#E8E4DF',
  fHair:       '#1A0E08',
  fShoe:       '#0D0D0D',

  ivory:       '#F2EDE4',
  ivoryDim:    'rgba(242,237,228,0.35)',
};

// ─── Gradient defs ────────────────────────────────────────────────────────────
function Defs({ id }: { id: string }) {
  return (
    <defs>
      {/* Fuselage outer radial gradient — dark at edges, slightly lighter at top */}
      <radialGradient id={`${id}-fuse`} cx="50%" cy="35%" r="60%">
        <stop offset="0%"   stopColor="#1A3045" />
        <stop offset="100%" stopColor="#060E14" />
      </radialGradient>

      {/* Cabin interior — lighter center, darker edges */}
      <radialGradient id={`${id}-cabin`} cx="50%" cy="40%" r="65%">
        <stop offset="0%"   stopColor="#243D52" />
        <stop offset="100%" stopColor="#0F1E2A" />
      </radialGradient>

      {/* Floor wood grain */}
      <linearGradient id={`${id}-floor`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%"   stopColor="#2A1A0C" />
        <stop offset="50%"  stopColor="#1E1208" />
        <stop offset="100%" stopColor="#150D06" />
      </linearGradient>

      {/* Seat leather */}
      <linearGradient id={`${id}-seat`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%"   stopColor="#eadbc5" />
        <stop offset="40%"  stopColor="#ab927a" />
        <stop offset="100%" stopColor="#796655" />
      </linearGradient>

      {/* Seat cushion top */}
      <linearGradient id={`${id}-cushion`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%"   stopColor="#e2ceb5" />
        <stop offset="100%" stopColor="#ab927a" />
      </linearGradient>

      {/* Window sky */}
      <radialGradient id={`${id}-win`} cx="40%" cy="30%" r="70%">
        <stop offset="0%"   stopColor="#1A4060" />
        <stop offset="100%" stopColor="#0A1A28" />
      </radialGradient>

      {/* Overhead light strip */}
      <linearGradient id={`${id}-light`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%"   stopColor="rgba(220,210,190,0)" />
        <stop offset="30%"  stopColor="rgba(220,210,190,0.18)" />
        <stop offset="70%"  stopColor="rgba(220,210,190,0.18)" />
        <stop offset="100%" stopColor="rgba(220,210,190,0)" />
      </linearGradient>

      {/* Skin gradient */}
      <radialGradient id={`${id}-skin`} cx="40%" cy="35%" r="65%">
        <stop offset="0%"   stopColor="#D8A87C" />
        <stop offset="100%" stopColor="#9A6A45" />
      </radialGradient>

      {/* Ambient occlusion at floor/wall join */}
      <linearGradient id={`${id}-ao`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%"   stopColor="rgba(0,0,0,0)" />
        <stop offset="100%" stopColor="rgba(0,0,0,0.55)" />
      </linearGradient>
    </defs>
  );
}

// ─── Executive leather seat ───────────────────────────────────────────────────
interface SeatProps {
  cx: number;       // center x
  floorY: number;   // floor y
  cabinH: number;   // cabin height in px
  id: string;
  occupied?: boolean;
  facingRight?: boolean;
}

function ExecSeat({ cx, floorY, cabinH, id, occupied = false, facingRight = false }: SeatProps) {
  const seatH   = cabinH * 0.085;  // cushion height
  const seatW   = Math.min(19 * SCALE_PX, cabinH * 0.28);  // cushion width
  const backH   = cabinH * 0.32;   // back height
  const backW   = seatW * 0.92;
  const legH    = 18 * SCALE_PX - seatH;
  const armW    = seatW * 0.12;
  const armH    = backH * 0.55;
  const armY    = floorY - 18 * SCALE_PX - armH;

  const cushY   = floorY - 18 * SCALE_PX;
  const backY   = cushY - backH;
  const legY    = floorY - legH;

  const dir = facingRight ? 1 : -1;

  return (
    <g>
      {/* Seat legs */}
      <rect x={cx - seatW * 0.35} y={legY} width={seatW * 0.08} height={legH} rx="1" fill={C.seatMetal} opacity="0.7" />
      <rect x={cx + seatW * 0.27} y={legY} width={seatW * 0.08} height={legH} rx="1" fill={C.seatMetal} opacity="0.7" />

      {/* Seat back */}
      <rect
        x={cx - backW / 2}
        y={backY}
        width={backW}
        height={backH}
        rx="4"
        fill={`url(#${id}-seat)`}
      />
      {/* Back highlight */}
      <rect
        x={cx - backW / 2 + 3}
        y={backY + 4}
        width={backW * 0.3}
        height={backH - 8}
        rx="3"
        fill="rgba(255,255,255,0.04)"
      />
      {/* Headrest */}
      <rect
        x={cx - backW * 0.38}
        y={backY - 2}
        width={backW * 0.76}
        height={backH * 0.22}
        rx="5"
        fill={`url(#${id}-seat)`}
      />
      {/* Headrest highlight */}
      <rect
        x={cx - backW * 0.2}
        y={backY}
        width={backW * 0.4}
        height={backH * 0.1}
        rx="3"
        fill="rgba(255,255,255,0.06)"
      />

      {/* Seat cushion */}
      <rect
        x={cx - seatW / 2}
        y={cushY}
        width={seatW}
        height={seatH}
        rx="3"
        fill={`url(#${id}-cushion)`}
      />
      {/* Cushion highlight */}
      <ellipse
        cx={cx}
        cy={cushY + seatH * 0.3}
        rx={seatW * 0.3}
        ry={seatH * 0.25}
        fill="rgba(255,255,255,0.05)"
      />

      {/* Armrests */}
      <rect
        x={cx - seatW / 2 - armW}
        y={armY}
        width={armW}
        height={armH}
        rx="2"
        fill={C.seatMetal}
        opacity="0.6"
      />
      <rect
        x={cx + seatW / 2}
        y={armY}
        width={armW}
        height={armH}
        rx="2"
        fill={C.seatMetal}
        opacity="0.6"
      />

      {/* Stitching lines on back */}
      {[0.25, 0.5, 0.75].map((t, i) => (
        <line
          key={i}
          x1={cx - backW / 2 + 5}
          y1={backY + backH * t}
          x2={cx + backW / 2 - 5}
          y2={backY + backH * t}
          stroke={C.seatStitch}
          strokeWidth="0.7"
          strokeDasharray="3 2"
        />
      ))}

      {/* Occupied indicator — subtle glow on cushion */}
      {occupied && (
        <ellipse
          cx={cx}
          cy={cushY + seatH * 0.5}
          rx={seatW * 0.45}
          ry={seatH * 0.4}
          fill="rgba(197,173,130,0.06)"
        />
      )}

      {/* Facing direction indicator — subtle shadow on one side */}
      <rect
        x={dir > 0 ? cx + seatW / 2 - 4 : cx - seatW / 2}
        y={backY}
        width={4}
        height={backH + seatH}
        fill="rgba(0,0,0,0.25)"
        rx="1"
      />
    </g>
  );
}

// ─── Oval window ──────────────────────────────────────────────────────────────
function CabinWindow({ cx, cy, id }: { cx: number; cy: number; id: string }) {
  return (
    <g>
      {/* Frame */}
      <ellipse cx={cx} cy={cy} rx={9} ry={13} fill={C.winFrame} />
      {/* Glass */}
      <ellipse cx={cx} cy={cy} rx={7} ry={11} fill={`url(#${id}-win)`} />
      {/* Sky reflection */}
      <ellipse cx={cx - 1} cy={cy - 3} rx={3} ry={4} fill={C.winReflect} />
      {/* Frame highlight */}
      <ellipse cx={cx} cy={cy} rx={9} ry={13} fill="none" stroke="rgba(197,173,130,0.2)" strokeWidth="0.8" />
    </g>
  );
}

// ─── Dimension annotation ─────────────────────────────────────────────────────
function DimLine({
  x, y1, y2, label, sublabel, side = 'right',
}: {
  x: number; y1: number; y2: number;
  label: string; sublabel?: string;
  side?: 'left' | 'right';
}) {
  const mid = (y1 + y2) / 2;
  const tx  = side === 'right' ? x + 10 : x - 10;
  const ta  = side === 'right' ? 'start' : 'end';
  return (
    <g>
      <line x1={x} y1={y1} x2={x} y2={y2} stroke={C.gold} strokeWidth="0.9" opacity="0.7" />
      <line x1={x - 5} y1={y1} x2={x + 5} y2={y1} stroke={C.gold} strokeWidth="0.9" opacity="0.7" />
      <line x1={x - 5} y1={y2} x2={x + 5} y2={y2} stroke={C.gold} strokeWidth="0.9" opacity="0.7" />
      <text x={tx} y={mid - 4} fontSize="9" fill={C.gold} fontFamily="var(--font-sans)" textAnchor={ta}>{label}</text>
      {sublabel && (
        <text x={tx} y={mid + 7} fontSize="7.5" fill={C.goldDim} fontFamily="var(--font-sans)" textAnchor={ta}>{sublabel}</text>
      )}
    </g>
  );
}

function DimWidth({
  x1, x2, y, label, sublabel,
}: {
  x1: number; x2: number; y: number;
  label: string; sublabel?: string;
}) {
  const mid = (x1 + x2) / 2;
  return (
    <g>
      <line x1={x1} y1={y} x2={x2} y2={y} stroke={C.gold} strokeWidth="0.9" opacity="0.7" />
      <line x1={x1} y1={y - 5} x2={x1} y2={y + 5} stroke={C.gold} strokeWidth="0.9" opacity="0.7" />
      <line x1={x2} y1={y - 5} x2={x2} y2={y + 5} stroke={C.gold} strokeWidth="0.9" opacity="0.7" />
      <text x={mid} y={y + 16} fontSize="9" fill={C.gold} fontFamily="var(--font-sans)" textAnchor="middle">{label}</text>
      {sublabel && (
        <text x={mid} y={y + 27} fontSize="7.5" fill={C.goldDim} fontFamily="var(--font-sans)" textAnchor="middle">{sublabel}</text>
      )}
    </g>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export interface AircraftCabinCutawayProps {
  aircraft: ShowroomAircraft;
  passengerHeightIn: number;
  gender: Gender;
  position: Position;
  unit: UnitSystem;
  /** Unique id prefix for gradient defs — required when multiple instances render */
  instanceId?: string;
}

export default function AircraftCabinCutaway(props: AircraftCabinCutawayProps) {
  return FLAGSHIP_CABINS.has(props.aircraft.id)
    ? <FlagshipCabinPlate {...props} />
    : <IllustrativeCabinCutaway {...props} />;
}

function IllustrativeCabinCutaway({
  aircraft,
  passengerHeightIn,
  gender,
  position,
  unit,
  instanceId,
}: AircraftCabinCutawayProps) {
  const uniqueId = useId();
  const id = `${instanceId ?? 'acc'}-${uniqueId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const cabinHeightIn = aircraft.cabinHeightIn;
  const cabinWidthIn  = aircraft.cabinWidthIn;
  const aisleHeightIn = aircraft.aisleHeightIn;

  const cabinH = cabinHeightIn * SCALE_PX;
  const cabinW = cabinWidthIn  * SCALE_PX;

  // Layout constants
  const padLeft   = 72;   // space for left dimension lines
  const padRight  = 72;   // space for right dimension lines
  const padTop    = 36;
  const padBottom = 60;   // space for width annotation

  // Fuselage is slightly larger than cabin interior
  const fuseExtraW = 22;  // px each side
  const fuseExtraH = 28;  // px top + bottom
  const fuseW = cabinW + fuseExtraW * 2;
  const fuseH = cabinH + fuseExtraH * 2;

  const svgW = Math.max(fuseW, 110 * SCALE_PX + fuseExtraW * 2) + padLeft + padRight;
  const svgH = Math.max(fuseH, 90 * SCALE_PX + fuseExtraH * 2) + padTop + padBottom;

  // Key Y coordinates (SVG top-down)
  const fuseCX = svgW / 2;
  const fuseCY = svgH - padBottom - fuseH / 2;
  const floorY = fuseCY + fuseH / 2 - fuseExtraH;
  const ceilY  = floorY - cabinH;

  // Cabin interior left/right edges
  const cabinLeft  = fuseCX - cabinW / 2;
  const cabinRight = fuseCX + cabinW / 2;

  // Seat positions — two seats per side, club configuration
  const seatOffset = cabinW * 0.22;
  const leftSeatX  = fuseCX - seatOffset;
  const rightSeatX = fuseCX + seatOffset;

  // Passenger position — center aisle, slightly right of center
  const passengerX = fuseCX + cabinW * 0.05;

  // Seat surface Y
  const seatSurfaceY = floorY - 18 * SCALE_PX;

  // Effective position — clamp to seated if passenger exceeds cabin
  const effectivePosition: Position = (position === 'standing' && passengerHeightIn > cabinHeightIn)
    ? 'seated'
    : position;

  // Passenger height bar
  const personH    = passengerHeightIn * SCALE_PX;
  const art = PASSENGER_ART[gender][effectivePosition];
  const drawnHeight = personH * art.heightRatio;
  const drawnWidth = drawnHeight * art.width / art.height;
  const seated = effectivePosition === 'seated';
  const personBaseY = seated ? seatSurfaceY + drawnHeight * art.hipFromFeet : floorY;
  const personTopY = personBaseY - drawnHeight;
  const isClamped   = effectivePosition === 'standing' && personTopY < ceilY;

  // Window positions — two per side, at shoulder height
  const winY = ceilY + cabinH * 0.28;

  return (
    <svg
      viewBox={`0 0 ${svgW} ${svgH}`}
      width="100%"
      height="auto"
      style={{ maxHeight: '490px' }}
      aria-label={`${aircraft.fullName} cabin cross-section — ${fmt(cabinWidthIn, unit)} wide × ${fmt(cabinHeightIn, unit)} tall`}
    >
      <Defs id={id} />

      {/* ── Fuselage outer skin ── */}
      <ellipse
        cx={fuseCX} cy={fuseCY}
        rx={fuseW / 2} ry={fuseH / 2}
        fill={`url(#${id}-fuse)`}
        stroke={C.fuseRimDim}
        strokeWidth="1.5"
      />

      {/* Fuselage rim highlight — top arc */}
      <path
        d={`M ${fuseCX - fuseW * 0.4},${fuseCY - fuseH * 0.45} Q ${fuseCX},${fuseCY - fuseH * 0.55} ${fuseCX + fuseW * 0.4},${fuseCY - fuseH * 0.45}`}
        fill="none"
        stroke="rgba(197,173,130,0.12)"
        strokeWidth="2"
      />

      {/* ── Cabin interior ── */}
      <ellipse
        cx={fuseCX} cy={fuseCY}
        rx={cabinW / 2} ry={fuseH / 2 - fuseExtraH + 2}
        fill={`url(#${id}-cabin)`}
      />

      {/* ── Overhead panel ── */}
      <rect
        x={cabinLeft + 4}
        y={ceilY - 2}
        width={cabinW - 8}
        height={12}
        rx="2"
        fill={C.overheadBg}
      />
      {/* Lighting strip */}
      <rect
        x={cabinLeft + 8}
        y={ceilY + 2}
        width={cabinW - 16}
        height={4}
        rx="1"
        fill={`url(#${id}-light)`}
      />

      {/* ── Floor ── */}
      <rect
        x={cabinLeft}
        y={floorY - 6}
        width={cabinW}
        height={6}
        fill={`url(#${id}-floor)`}
      />
      {/* Floor wood grain lines */}
      {Array.from({ length: 5 }).map((_, i) => (
        <line
          key={i}
          x1={cabinLeft + (cabinW / 6) * (i + 1)}
          y1={floorY - 6}
          x2={cabinLeft + (cabinW / 6) * (i + 1)}
          y2={floorY}
          stroke="rgba(0,0,0,0.3)"
          strokeWidth="0.5"
        />
      ))}
      {/* Floor ambient occlusion at walls */}
      <rect
        x={cabinLeft}
        y={floorY - 6}
        width={cabinW * 0.12}
        height={6}
        fill="rgba(0,0,0,0.4)"
      />
      <rect
        x={cabinRight - cabinW * 0.12}
        y={floorY - 6}
        width={cabinW * 0.12}
        height={6}
        fill="rgba(0,0,0,0.4)"
      />

      {/* ── Wall panel lines ── */}
      {/* Left wall vertical panel seam */}
      <line
        x1={cabinLeft + cabinW * 0.08}
        y1={ceilY + 10}
        x2={cabinLeft + cabinW * 0.08}
        y2={floorY - 6}
        stroke="rgba(197,173,130,0.08)"
        strokeWidth="0.8"
      />
      {/* Right wall vertical panel seam */}
      <line
        x1={cabinRight - cabinW * 0.08}
        y1={ceilY + 10}
        x2={cabinRight - cabinW * 0.08}
        y2={floorY - 6}
        stroke="rgba(197,173,130,0.08)"
        strokeWidth="0.8"
      />

      {/* ── Windows ── */}
      <CabinWindow cx={cabinLeft + cabinW * 0.1} cy={winY} id={id} />
      <CabinWindow cx={cabinRight - cabinW * 0.1} cy={winY} id={id} />

      {/* ── Seats — left side (facing right) ── */}
      <ExecSeat cx={leftSeatX}  floorY={floorY} cabinH={cabinH} id={id} facingRight={true} />

      {/* ── Seats — right side (facing left) ── */}
      <ExecSeat cx={rightSeatX} floorY={floorY} cabinH={cabinH} id={id} facingRight={false} occupied={true} />

      {/* ── Aisle center line ── */}
      <line
        x1={fuseCX}
        y1={floorY - 6}
        x2={fuseCX}
        y2={floorY}
        stroke={C.goldFaint}
        strokeWidth="0.6"
        strokeDasharray="4 3"
      />

      {/* ── Passenger figure ── */}
      <svg x={(seated ? rightSeatX : passengerX) - drawnWidth / 2} y={personTopY}
        width={drawnWidth} height={drawnHeight} viewBox={`${art.x} ${art.y} ${art.width} ${art.height}`}
        overflow="hidden" data-cabin-passenger={`${gender}-${effectivePosition}`}>
        <image href="/showroom/cabin/passengers.webp" width={art.sheetWidth} height={art.sheetHeight} />
      </svg>

      {/* ── Ceiling clamp warning ── */}
      {isClamped && (
        <line
          x1={fuseCX - 20} y1={ceilY}
          x2={fuseCX + 20} y2={ceilY}
          stroke="hsl(var(--fit-over-text))"
          strokeWidth="1.5"
          strokeDasharray="4 2"
        />
      )}

      {/* ── Dimension lines ── */}

      {/* Cabin height — right side */}
      <DimLine
        x={cabinRight + 28}
        y1={ceilY} y2={floorY}
        label={fmt(cabinHeightIn, unit)}
        sublabel={unit === 'imperial' ? `${cabinHeightIn} in` : inToFtIn(cabinHeightIn)}
        side="right"
      />

      {/* Passenger height — left side, gold if fits, amber if clamped */}
      <g opacity={isClamped ? 0.7 : 0.85}>
        <line
          x1={cabinLeft - 28}
          y1={personTopY}
          x2={cabinLeft - 28}
          y2={personBaseY}
          stroke={isClamped ? 'hsl(var(--fit-over-text))' : C.gold}
          strokeWidth="0.9"
        />
        <line x1={cabinLeft - 33} y1={personTopY}  x2={cabinLeft - 23} y2={personTopY}  stroke={isClamped ? 'hsl(var(--fit-over-text))' : C.gold} strokeWidth="0.9" />
        <line x1={cabinLeft - 33} y1={personBaseY} x2={cabinLeft - 23} y2={personBaseY} stroke={isClamped ? 'hsl(var(--fit-over-text))' : C.gold} strokeWidth="0.9" />
        <text
          x={cabinLeft - 36}
          y={(personTopY + personBaseY) / 2 - 4}
          fontSize="9"
          fill={isClamped ? 'hsl(var(--fit-over-text))' : C.gold}
          fontFamily="var(--font-sans)"
          textAnchor="end"
        >
          {fmt(passengerHeightIn, unit)}
        </text>
        <text
          x={cabinLeft - 36}
          y={(personTopY + personBaseY) / 2 + 7}
          fontSize="7.5"
          fill={C.goldDim}
          fontFamily="var(--font-sans)"
          textAnchor="end"
        >
          {effectivePosition === 'seated' ? 'seated' : 'standing'}
        </text>
      </g>

      {/* Cabin width — below fuselage */}
      <DimWidth
        x1={cabinLeft}
        x2={cabinRight}
        y={floorY + 22}
        label={fmt(cabinWidthIn, unit)}
        sublabel={unit === 'imperial' ? `${cabinWidthIn} in` : inToFtIn(cabinWidthIn)}
      />

      {/* Aisle height — if documented */}
      {aisleHeightIn != null && (
        <g opacity="0.55">
          <line
            x1={fuseCX - 8} y1={floorY - aisleHeightIn * SCALE_PX}
            x2={fuseCX + 8} y2={floorY - aisleHeightIn * SCALE_PX}
            stroke={C.ivory}
            strokeWidth="0.8"
            strokeDasharray="3 2"
          />
          <text
            x={fuseCX + 12}
            y={floorY - aisleHeightIn * SCALE_PX + 3}
            fontSize="7.5"
            fill={C.ivoryDim}
            fontFamily="var(--font-sans)"
          >
            Aisle {fmt(aisleHeightIn, unit)}
          </text>
        </g>
      )}

      {/* ── Illustrative disclaimer ── */}
      <text
        x={padLeft / 2}
        y={svgH - 5}
        fontSize="6.5"
        fill="rgba(242,237,228,0.18)"
        fontFamily="var(--font-sans)"
      >
        Illustrative — not an engineering drawing
      </text>
    </svg>
  );
}

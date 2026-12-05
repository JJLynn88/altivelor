/**
 * CabinCrossSection — Physically accurate cabin cross-section diagram.
 *
 * DESIGN PRINCIPLES:
 * - All aircraft are drawn at the same physical scale (1 inch = SCALE_PX pixels).
 * - The SVG viewport expands to fit the tallest element being compared.
 * - Human figures are drawn with realistic professional appearance:
 *   business attire, natural skin tone, visible anatomical proportions.
 * - A passenger is NEVER shown standing comfortably in a cabin shorter than
 *   their height — the silhouette clips at the cabin ceiling and a warning
 *   is displayed.
 * - Dimensions are labeled with leader lines, not embedded in the geometry.
 * - Where manufacturer cross-section geometry is unavailable, a clearly
 *   labeled curved envelope (truncated-ellipse approximation from
 *   src/lib/cabin-envelope.ts) is drawn with a disclaimer.
 *
 * DATA SOURCES:
 * - Cabin height and width from manufacturer published specifications.
 * - See showroom-data.ts for per-aircraft source notes.
 */

import { useState } from 'react';
import { AlertTriangle, Info } from 'lucide-react';
import type { ShowroomAircraft } from '@/lib/showroom-data';
import { cabinEnvelope, crossSectionPath } from '@/lib/cabin-envelope';

// ─── Scale ────────────────────────────────────────────────────────────────────
// 1 real inch = SCALE_PX SVG pixels. At this scale a 6 ft person is 72 * 2 = 144px.
const SCALE_PX = 2.0;

// ─── Height range ─────────────────────────────────────────────────────────────
export const MIN_HEIGHT_IN = 60;   // 5 ft 0 in
export const MAX_HEIGHT_IN = 80;   // 6 ft 8 in
export const DEFAULT_HEIGHT_IN = 70; // 5 ft 10 in

// Reference height all paths are defined at
const REF_HEIGHT_IN = 72;

// ─── Helpers ──────────────────────────────────────────────────────────────────
function inToFtIn(inches: number): string {
  const ft = Math.floor(inches / 12);
  const inn = inches % 12;
  return inn === 0 ? `${ft} ft` : `${ft} ft ${inn} in`;
}

// ─── Colour palette for figures ───────────────────────────────────────────────
// Male: dark navy suit, white shirt, medium skin
// Female: charcoal suit, medium skin, dark hair
const MALE_COLORS = {
  skin:        '#C8956C',
  skinDark:    '#A0714F',
  suit:        '#1C2B3A',
  suitShad:    '#111E29',
  shirt:       '#F0EDE8',
  hair:        '#2C1A0E',
  shoe:        '#0D0D0D',
};

const FEMALE_COLORS = {
  skin:        '#C8956C',
  skinDark:    '#A0714F',
  suit:        '#2E2E3A',
  suitShad:    '#1A1A24',
  shirt:       '#E8E4DF',
  hair:        '#1A0E08',
  shoe:        '#0D0D0D',
};

// ─── Standing male figure ─────────────────────────────────────────────────────
// All measurements in inches at REF_HEIGHT_IN=72, scaled by s = totalIn/72.
// SVG origin is top of head; Y increases downward.
function StandingMale({ totalIn, x, y }: { totalIn: number; x: number; y: number }) {
  const s = (totalIn / REF_HEIGHT_IN) * SCALE_PX;
  const c = MALE_COLORS;

  // Proportions (inches from top of head at 72 in reference)
  const headCy = 4.5;
  const headRx = 4.2;
  const headRy = 4.5;

  const neckTop = 9;
  const neckBot = 12.5;
  const neckHW = 2.2; // half-width

  // Shoulders
  const shldY = 13;
  const shldHW = 9.5; // half shoulder width

  // Collar / shirt visible above jacket
  const collarTop = 12.5;
  const collarBot = 16;
  const collarHW = 3.5;

  // Jacket torso
  const jacketTop = shldY;
  const jacketBot = 44;
  const hipHW = 7.8;

  // Arms
  const armTopY = shldY;
  const armBotY = 51;
  const armHW = 2.8;
  // Hands
  const handTop = 51;
  const handBot = 55;
  const handHW = 2.2;

  // Trousers
  const trouserTop = 44;
  const trouserBot = 70;
  const legHW = 3.8;
  const legGap = 1.8;

  // Shoes
  const shoeBot = 72;
  const shoeHW = 4.5;

  // Hair
  const hairTop = -0.5;
  const hairBot = 3.5;

  const p = (v: number) => v * s;

  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* ── Shoes ── */}
      <ellipse cx={p(-legGap - legHW * 0.5)} cy={p(shoeBot)} rx={p(shoeHW)} ry={p(1.2)} fill={c.shoe} />
      <ellipse cx={p(legGap + legHW * 0.5)} cy={p(shoeBot)} rx={p(shoeHW)} ry={p(1.2)} fill={c.shoe} />

      {/* ── Trousers ── */}
      {/* Left leg */}
      <path
        d={`M ${p(-legGap - legHW * 2)},${p(trouserTop)} L ${p(-legGap)},${p(trouserTop)} L ${p(-legGap)},${p(trouserBot)} L ${p(-legGap - legHW * 2)},${p(trouserBot)} Z`}
        fill={c.suit}
      />
      {/* Right leg */}
      <path
        d={`M ${p(legGap)},${p(trouserTop)} L ${p(legGap + legHW * 2)},${p(trouserTop)} L ${p(legGap + legHW * 2)},${p(trouserBot)} L ${p(legGap)},${p(trouserBot)} Z`}
        fill={c.suit}
      />
      {/* Leg shadow/crease */}
      <line x1={p(-legGap - legHW)} y1={p(trouserTop + 2)} x2={p(-legGap - legHW)} y2={p(trouserBot - 2)} stroke={c.suitShad} strokeWidth={p(0.4)} strokeOpacity="0.5" />
      <line x1={p(legGap + legHW)} y1={p(trouserTop + 2)} x2={p(legGap + legHW)} y2={p(trouserBot - 2)} stroke={c.suitShad} strokeWidth={p(0.4)} strokeOpacity="0.5" />

      {/* ── Jacket body ── */}
      <path
        d={`M ${p(-shldHW)},${p(jacketTop)} L ${p(shldHW)},${p(jacketTop)} L ${p(hipHW)},${p(jacketBot)} L ${p(-hipHW)},${p(jacketBot)} Z`}
        fill={c.suit}
      />
      {/* Jacket shadow on sides */}
      <path
        d={`M ${p(-shldHW)},${p(jacketTop)} L ${p(-shldHW - 1)},${p(jacketTop + 4)} L ${p(-hipHW - 1)},${p(jacketBot)} L ${p(-hipHW)},${p(jacketBot)} Z`}
        fill={c.suitShad} fillOpacity="0.5"
      />
      <path
        d={`M ${p(shldHW)},${p(jacketTop)} L ${p(shldHW + 1)},${p(jacketTop + 4)} L ${p(hipHW + 1)},${p(jacketBot)} L ${p(hipHW)},${p(jacketBot)} Z`}
        fill={c.suitShad} fillOpacity="0.5"
      />

      {/* ── Shirt / collar visible ── */}
      <path
        d={`M ${p(-collarHW)},${p(collarTop)} L ${p(collarHW)},${p(collarTop)} L ${p(collarHW * 0.6)},${p(collarBot)} L ${p(-collarHW * 0.6)},${p(collarBot)} Z`}
        fill={c.shirt}
      />
      {/* Jacket lapels */}
      <path
        d={`M ${p(-shldHW * 0.6)},${p(shldY)} L ${p(-collarHW)},${p(collarTop + 1)} L ${p(-collarHW * 0.5)},${p(jacketTop + 14)} Z`}
        fill={c.suit}
      />
      <path
        d={`M ${p(shldHW * 0.6)},${p(shldY)} L ${p(collarHW)},${p(collarTop + 1)} L ${p(collarHW * 0.5)},${p(jacketTop + 14)} Z`}
        fill={c.suit}
      />

      {/* ── Arms ── */}
      {/* Left arm */}
      <path
        d={`M ${p(-shldHW)},${p(armTopY)} L ${p(-shldHW - armHW * 2)},${p(armTopY)} L ${p(-hipHW - armHW * 1.5)},${p(armBotY)} L ${p(-hipHW)},${p(armBotY)} Z`}
        fill={c.suit}
      />
      {/* Right arm */}
      <path
        d={`M ${p(shldHW)},${p(armTopY)} L ${p(shldHW + armHW * 2)},${p(armTopY)} L ${p(hipHW + armHW * 1.5)},${p(armBotY)} L ${p(hipHW)},${p(armBotY)} Z`}
        fill={c.suit}
      />
      {/* Arm shadow */}
      <path
        d={`M ${p(-shldHW - armHW * 2)},${p(armTopY)} L ${p(-shldHW - armHW * 2 - 0.8)},${p(armTopY + 4)} L ${p(-hipHW - armHW * 1.5 - 0.8)},${p(armBotY)} L ${p(-hipHW - armHW * 1.5)},${p(armBotY)} Z`}
        fill={c.suitShad} fillOpacity="0.4"
      />

      {/* ── Hands ── */}
      <ellipse cx={p(-hipHW - armHW * 0.8)} cy={p((handTop + handBot) / 2)} rx={p(handHW)} ry={p(2.2)} fill={c.skin} />
      <ellipse cx={p(hipHW + armHW * 0.8)} cy={p((handTop + handBot) / 2)} rx={p(handHW)} ry={p(2.2)} fill={c.skin} />

      {/* ── Neck ── */}
      <path
        d={`M ${p(-neckHW)},${p(neckTop)} L ${p(neckHW)},${p(neckTop)} L ${p(neckHW)},${p(neckBot)} L ${p(-neckHW)},${p(neckBot)} Z`}
        fill={c.skin}
      />

      {/* ── Head ── */}
      <ellipse cx={0} cy={p(headCy)} rx={p(headRx)} ry={p(headRy)} fill={c.skin} />
      {/* Ear */}
      <ellipse cx={p(-headRx + 0.5)} cy={p(headCy + 1)} rx={p(1.2)} ry={p(1.8)} fill={c.skinDark} />
      <ellipse cx={p(headRx - 0.5)} cy={p(headCy + 1)} rx={p(1.2)} ry={p(1.8)} fill={c.skinDark} />
      {/* Facial features */}
      <ellipse cx={p(-1.5)} cy={p(headCy - 0.5)} rx={p(1.0)} ry={p(0.7)} fill={c.skinDark} fillOpacity="0.5" />
      <ellipse cx={p(1.5)} cy={p(headCy - 0.5)} rx={p(1.0)} ry={p(0.7)} fill={c.skinDark} fillOpacity="0.5" />
      {/* Mouth */}
      <path d={`M ${p(-1.5)},${p(headCy + 2.2)} Q 0,${p(headCy + 3)} ${p(1.5)},${p(headCy + 2.2)}`} stroke={c.skinDark} strokeWidth={p(0.4)} fill="none" strokeOpacity="0.6" />

      {/* ── Hair ── */}
      <ellipse cx={0} cy={p(hairTop + (hairBot - hairTop) / 2)} rx={p(headRx + 0.3)} ry={p((hairBot - hairTop) / 2 + 0.5)} fill={c.hair} />
      {/* Hair doesn't cover face — clip bottom of hair ellipse */}
      <ellipse cx={0} cy={p(headCy)} rx={p(headRx - 0.3)} ry={p(headRy - 0.5)} fill={c.skin} />
      {/* Re-draw ears over hair */}
      <ellipse cx={p(-headRx + 0.5)} cy={p(headCy + 1)} rx={p(1.2)} ry={p(1.8)} fill={c.skinDark} />
      <ellipse cx={p(headRx - 0.5)} cy={p(headCy + 1)} rx={p(1.2)} ry={p(1.8)} fill={c.skinDark} />
      {/* Re-draw face features */}
      <ellipse cx={p(-1.5)} cy={p(headCy - 0.5)} rx={p(1.0)} ry={p(0.7)} fill={c.skinDark} fillOpacity="0.5" />
      <ellipse cx={p(1.5)} cy={p(headCy - 0.5)} rx={p(1.0)} ry={p(0.7)} fill={c.skinDark} fillOpacity="0.5" />
      <path d={`M ${p(-1.5)},${p(headCy + 2.2)} Q 0,${p(headCy + 3)} ${p(1.5)},${p(headCy + 2.2)}`} stroke={c.skinDark} strokeWidth={p(0.4)} fill="none" strokeOpacity="0.6" />

      {/* ── Subtle outline ── */}
      <ellipse cx={0} cy={p(headCy)} rx={p(headRx)} ry={p(headRy)} fill="none" stroke={c.skinDark} strokeWidth={p(0.3)} strokeOpacity="0.4" />
    </g>
  );
}

// ─── Standing female figure ───────────────────────────────────────────────────
function StandingFemale({ totalIn, x, y }: { totalIn: number; x: number; y: number }) {
  const s = (totalIn / REF_HEIGHT_IN) * SCALE_PX;
  const c = FEMALE_COLORS;

  const headCy = 4.5;
  const headRx = 4.0;
  const headRy = 4.5;

  const neckTop = 9;
  const neckBot = 12.5;
  const neckHW = 2.0;

  const shldY = 13;
  const shldHW = 8.0;

  const waistY = 30;
  const waistHW = 5.5;

  const hipY = 42;
  const hipHW = 8.5;

  const jacketBot = 44;

  const armTopY = shldY;
  const armBotY = 50;
  const armHW = 2.4;

  const handTop = 50;
  const handBot = 54;
  const handHW = 2.0;

  const trouserTop = 44;
  const trouserBot = 70;
  const legHW = 3.4;
  const legGap = 1.5;

  const shoeBot = 72;

  const hairTop = -1.5;
  const hairBot = 6;

  const p = (v: number) => v * s;

  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* ── Shoes ── */}
      <ellipse cx={p(-legGap - legHW * 0.5)} cy={p(shoeBot)} rx={p(4.0)} ry={p(1.1)} fill={c.shoe} />
      <ellipse cx={p(legGap + legHW * 0.5)} cy={p(shoeBot)} rx={p(4.0)} ry={p(1.1)} fill={c.shoe} />

      {/* ── Trousers ── */}
      <path
        d={`M ${p(-legGap - legHW * 2)},${p(trouserTop)} L ${p(-legGap)},${p(trouserTop)} L ${p(-legGap)},${p(trouserBot)} L ${p(-legGap - legHW * 2)},${p(trouserBot)} Z`}
        fill={c.suit}
      />
      <path
        d={`M ${p(legGap)},${p(trouserTop)} L ${p(legGap + legHW * 2)},${p(trouserTop)} L ${p(legGap + legHW * 2)},${p(trouserBot)} L ${p(legGap)},${p(trouserBot)} Z`}
        fill={c.suit}
      />

      {/* ── Jacket body — fitted silhouette ── */}
      <path
        d={`M ${p(-shldHW)},${p(shldY)} L ${p(shldHW)},${p(shldY)} L ${p(waistHW)},${p(waistY)} L ${p(hipHW)},${p(hipY)} L ${p(-hipHW)},${p(hipY)} L ${p(-waistHW)},${p(waistY)} Z`}
        fill={c.suit}
      />
      {/* Jacket shadow */}
      <path
        d={`M ${p(-shldHW)},${p(shldY)} L ${p(-shldHW - 0.8)},${p(shldY + 4)} L ${p(-waistHW - 0.8)},${p(waistY)} L ${p(-hipHW - 0.8)},${p(hipY)} L ${p(-hipHW)},${p(hipY)} L ${p(-waistHW)},${p(waistY)} Z`}
        fill={c.suitShad} fillOpacity="0.45"
      />

      {/* ── Shirt ── */}
      <path
        d={`M ${p(-2.8)},${p(neckBot)} L ${p(2.8)},${p(neckBot)} L ${p(2.0)},${p(jacketBot - 10)} L ${p(-2.0)},${p(jacketBot - 10)} Z`}
        fill={c.shirt}
      />

      {/* ── Arms ── */}
      <path
        d={`M ${p(-shldHW)},${p(armTopY)} L ${p(-shldHW - armHW * 2)},${p(armTopY)} L ${p(-hipHW - armHW * 1.2)},${p(armBotY)} L ${p(-hipHW)},${p(armBotY)} Z`}
        fill={c.suit}
      />
      <path
        d={`M ${p(shldHW)},${p(armTopY)} L ${p(shldHW + armHW * 2)},${p(armTopY)} L ${p(hipHW + armHW * 1.2)},${p(armBotY)} L ${p(hipHW)},${p(armBotY)} Z`}
        fill={c.suit}
      />

      {/* ── Hands ── */}
      <ellipse cx={p(-hipHW - armHW * 0.7)} cy={p((handTop + handBot) / 2)} rx={p(handHW)} ry={p(2.0)} fill={c.skin} />
      <ellipse cx={p(hipHW + armHW * 0.7)} cy={p((handTop + handBot) / 2)} rx={p(handHW)} ry={p(2.0)} fill={c.skin} />

      {/* ── Neck ── */}
      <path
        d={`M ${p(-neckHW)},${p(neckTop)} L ${p(neckHW)},${p(neckTop)} L ${p(neckHW)},${p(neckBot)} L ${p(-neckHW)},${p(neckBot)} Z`}
        fill={c.skin}
      />

      {/* ── Head ── */}
      <ellipse cx={0} cy={p(headCy)} rx={p(headRx)} ry={p(headRy)} fill={c.skin} />
      <ellipse cx={p(-headRx + 0.5)} cy={p(headCy + 1)} rx={p(1.1)} ry={p(1.7)} fill={c.skinDark} />
      <ellipse cx={p(headRx - 0.5)} cy={p(headCy + 1)} rx={p(1.1)} ry={p(1.7)} fill={c.skinDark} />
      <ellipse cx={p(-1.4)} cy={p(headCy - 0.5)} rx={p(0.9)} ry={p(0.65)} fill={c.skinDark} fillOpacity="0.5" />
      <ellipse cx={p(1.4)} cy={p(headCy - 0.5)} rx={p(0.9)} ry={p(0.65)} fill={c.skinDark} fillOpacity="0.5" />
      <path d={`M ${p(-1.4)},${p(headCy + 2.2)} Q 0,${p(headCy + 3.2)} ${p(1.4)},${p(headCy + 2.2)}`} stroke={c.skinDark} strokeWidth={p(0.4)} fill="none" strokeOpacity="0.6" />

      {/* ── Hair (longer, feminine) ── */}
      {/* Back hair */}
      <ellipse cx={0} cy={p(hairTop + (hairBot - hairTop) / 2 + 1)} rx={p(headRx + 1.5)} ry={p((hairBot - hairTop) / 2 + 3)} fill={c.hair} />
      {/* Top hair */}
      <ellipse cx={0} cy={p(hairTop + 1)} rx={p(headRx + 0.5)} ry={p(3)} fill={c.hair} />
      {/* Re-draw face over hair */}
      <ellipse cx={0} cy={p(headCy)} rx={p(headRx - 0.2)} ry={p(headRy - 0.3)} fill={c.skin} />
      <ellipse cx={p(-headRx + 0.5)} cy={p(headCy + 1)} rx={p(1.1)} ry={p(1.7)} fill={c.skinDark} />
      <ellipse cx={p(headRx - 0.5)} cy={p(headCy + 1)} rx={p(1.1)} ry={p(1.7)} fill={c.skinDark} />
      <ellipse cx={p(-1.4)} cy={p(headCy - 0.5)} rx={p(0.9)} ry={p(0.65)} fill={c.skinDark} fillOpacity="0.5" />
      <ellipse cx={p(1.4)} cy={p(headCy - 0.5)} rx={p(0.9)} ry={p(0.65)} fill={c.skinDark} fillOpacity="0.5" />
      <path d={`M ${p(-1.4)},${p(headCy + 2.2)} Q 0,${p(headCy + 3.2)} ${p(1.4)},${p(headCy + 2.2)}`} stroke={c.skinDark} strokeWidth={p(0.4)} fill="none" strokeOpacity="0.6" />
    </g>
  );
}

// ─── Seated male figure ───────────────────────────────────────────────────────
// Seated: torso upright, thighs horizontal, lower legs hanging down.
// The figure's floor contact is at the bottom of the lower legs.
// seatedFloorY is the SVG Y of the floor.
function SeatedMale({ totalIn, x, seatedFloorY }: { totalIn: number; x: number; seatedFloorY: number }) {
  const s = (totalIn / REF_HEIGHT_IN) * SCALE_PX;
  const c = MALE_COLORS;

  // Seated proportions (inches from top of head)
  // Seated height ≈ 52% of standing = torso + head
  const headCy = 4.5;
  const headRx = 4.2;
  const headRy = 4.5;

  const neckTop = 9;
  const neckBot = 12.5;
  const neckHW = 2.2;

  const shldY = 13;
  const shldHW = 9.5;

  const hipY = 40;
  const hipHW = 7.8;

  const armBotY = 48;
  const armHW = 2.8;

  // Thighs extend horizontally from hip
  const thighLen = 18;
  const thighH = 5.5;
  const thighY = 38;

  // Lower legs hang down
  const lowerLegH = 18;
  const lowerLegW = 3.8;

  const handHW = 2.2;

  const hairTop = -0.5;
  const hairBot = 3.5;

  const p = (v: number) => v * s;

  // The figure's "floor" in the path system is at p(hipY + thighH + lowerLegH)
  // We want that to align with seatedFloorY.
  const figureBottom = p(hipY + thighH + lowerLegH);
  const topY = seatedFloorY - figureBottom;

  return (
    <g transform={`translate(${x}, ${topY})`}>
      {/* ── Shoes ── */}
      <ellipse cx={p(-hipHW - thighLen + lowerLegW / 2)} cy={p(hipY + thighH + lowerLegH)} rx={p(4.2)} ry={p(1.1)} fill={c.shoe} />
      <ellipse cx={p(hipHW + thighLen - lowerLegW / 2)} cy={p(hipY + thighH + lowerLegH)} rx={p(4.2)} ry={p(1.1)} fill={c.shoe} />

      {/* ── Lower legs ── */}
      <path
        d={`M ${p(-hipHW - thighLen)},${p(thighY + thighH)} L ${p(-hipHW - thighLen + lowerLegW * 2)},${p(thighY + thighH)} L ${p(-hipHW - thighLen + lowerLegW * 2)},${p(thighY + thighH + lowerLegH)} L ${p(-hipHW - thighLen)},${p(thighY + thighH + lowerLegH)} Z`}
        fill={c.suit}
      />
      <path
        d={`M ${p(hipHW + thighLen - lowerLegW * 2)},${p(thighY + thighH)} L ${p(hipHW + thighLen)},${p(thighY + thighH)} L ${p(hipHW + thighLen)},${p(thighY + thighH + lowerLegH)} L ${p(hipHW + thighLen - lowerLegW * 2)},${p(thighY + thighH + lowerLegH)} Z`}
        fill={c.suit}
      />

      {/* ── Thighs ── */}
      <path
        d={`M ${p(-hipHW)},${p(thighY)} L ${p(-hipHW - thighLen)},${p(thighY)} L ${p(-hipHW - thighLen)},${p(thighY + thighH)} L ${p(-hipHW)},${p(thighY + thighH)} Z`}
        fill={c.suit}
      />
      <path
        d={`M ${p(hipHW)},${p(thighY)} L ${p(hipHW + thighLen)},${p(thighY)} L ${p(hipHW + thighLen)},${p(thighY + thighH)} L ${p(hipHW)},${p(thighY + thighH)} Z`}
        fill={c.suit}
      />

      {/* ── Jacket torso ── */}
      <path
        d={`M ${p(-shldHW)},${p(shldY)} L ${p(shldHW)},${p(shldY)} L ${p(hipHW)},${p(hipY)} L ${p(-hipHW)},${p(hipY)} Z`}
        fill={c.suit}
      />
      {/* Shirt */}
      <path
        d={`M ${p(-3)},${p(neckBot)} L ${p(3)},${p(neckBot)} L ${p(2)},${p(shldY + 14)} L ${p(-2)},${p(shldY + 14)} Z`}
        fill={c.shirt}
      />
      {/* Lapels */}
      <path d={`M ${p(-shldHW * 0.6)},${p(shldY)} L ${p(-3)},${p(neckBot + 1)} L ${p(-2.5)},${p(shldY + 12)} Z`} fill={c.suit} />
      <path d={`M ${p(shldHW * 0.6)},${p(shldY)} L ${p(3)},${p(neckBot + 1)} L ${p(2.5)},${p(shldY + 12)} Z`} fill={c.suit} />

      {/* ── Arms ── */}
      <path
        d={`M ${p(-shldHW)},${p(shldY)} L ${p(-shldHW - armHW * 2)},${p(shldY)} L ${p(-hipHW - armHW * 1.5)},${p(armBotY)} L ${p(-hipHW)},${p(armBotY)} Z`}
        fill={c.suit}
      />
      <path
        d={`M ${p(shldHW)},${p(shldY)} L ${p(shldHW + armHW * 2)},${p(shldY)} L ${p(hipHW + armHW * 1.5)},${p(armBotY)} L ${p(hipHW)},${p(armBotY)} Z`}
        fill={c.suit}
      />

      {/* ── Hands ── */}
      <ellipse cx={p(-hipHW - armHW * 0.8)} cy={p(armBotY + 2)} rx={p(handHW)} ry={p(2.0)} fill={c.skin} />
      <ellipse cx={p(hipHW + armHW * 0.8)} cy={p(armBotY + 2)} rx={p(handHW)} ry={p(2.0)} fill={c.skin} />

      {/* ── Neck ── */}
      <path
        d={`M ${p(-neckHW)},${p(neckTop)} L ${p(neckHW)},${p(neckTop)} L ${p(neckHW)},${p(neckBot)} L ${p(-neckHW)},${p(neckBot)} Z`}
        fill={c.skin}
      />

      {/* ── Head ── */}
      <ellipse cx={0} cy={p(headCy)} rx={p(headRx)} ry={p(headRy)} fill={c.skin} />
      <ellipse cx={p(-headRx + 0.5)} cy={p(headCy + 1)} rx={p(1.2)} ry={p(1.8)} fill={c.skinDark} />
      <ellipse cx={p(headRx - 0.5)} cy={p(headCy + 1)} rx={p(1.2)} ry={p(1.8)} fill={c.skinDark} />
      <ellipse cx={p(-1.5)} cy={p(headCy - 0.5)} rx={p(1.0)} ry={p(0.7)} fill={c.skinDark} fillOpacity="0.5" />
      <ellipse cx={p(1.5)} cy={p(headCy - 0.5)} rx={p(1.0)} ry={p(0.7)} fill={c.skinDark} fillOpacity="0.5" />
      <path d={`M ${p(-1.5)},${p(headCy + 2.2)} Q 0,${p(headCy + 3)} ${p(1.5)},${p(headCy + 2.2)}`} stroke={c.skinDark} strokeWidth={p(0.4)} fill="none" strokeOpacity="0.6" />

      {/* ── Hair ── */}
      <ellipse cx={0} cy={p(hairTop + (hairBot - hairTop) / 2)} rx={p(headRx + 0.3)} ry={p((hairBot - hairTop) / 2 + 0.5)} fill={c.hair} />
      <ellipse cx={0} cy={p(headCy)} rx={p(headRx - 0.3)} ry={p(headRy - 0.5)} fill={c.skin} />
      <ellipse cx={p(-headRx + 0.5)} cy={p(headCy + 1)} rx={p(1.2)} ry={p(1.8)} fill={c.skinDark} />
      <ellipse cx={p(headRx - 0.5)} cy={p(headCy + 1)} rx={p(1.2)} ry={p(1.8)} fill={c.skinDark} />
      <ellipse cx={p(-1.5)} cy={p(headCy - 0.5)} rx={p(1.0)} ry={p(0.7)} fill={c.skinDark} fillOpacity="0.5" />
      <ellipse cx={p(1.5)} cy={p(headCy - 0.5)} rx={p(1.0)} ry={p(0.7)} fill={c.skinDark} fillOpacity="0.5" />
      <path d={`M ${p(-1.5)},${p(headCy + 2.2)} Q 0,${p(headCy + 3)} ${p(1.5)},${p(headCy + 2.2)}`} stroke={c.skinDark} strokeWidth={p(0.4)} fill="none" strokeOpacity="0.6" />
    </g>
  );
}

// ─── Seated female figure ─────────────────────────────────────────────────────
function SeatedFemale({ totalIn, x, seatedFloorY }: { totalIn: number; x: number; seatedFloorY: number }) {
  const s = (totalIn / REF_HEIGHT_IN) * SCALE_PX;
  const c = FEMALE_COLORS;

  const headCy = 4.5;
  const headRx = 4.0;
  const headRy = 4.5;

  const neckTop = 9;
  const neckBot = 12.5;
  const neckHW = 2.0;

  const shldY = 13;
  const shldHW = 8.0;

  const waistY = 30;
  const waistHW = 5.5;

  const hipY = 42;
  const hipHW = 8.5;

  const armBotY = 47;
  const armHW = 2.4;

  const thighLen = 17;
  const thighH = 5.0;
  const thighY = 40;

  const lowerLegH = 17;
  const lowerLegW = 3.4;

  const handHW = 2.0;

  const hairTop = -1.5;
  const hairBot = 6;

  const p = (v: number) => v * s;

  const figureBottom = p(thighY + thighH + lowerLegH);
  const topY = seatedFloorY - figureBottom;

  return (
    <g transform={`translate(${x}, ${topY})`}>
      {/* ── Shoes ── */}
      <ellipse cx={p(-hipHW - thighLen + lowerLegW / 2)} cy={p(thighY + thighH + lowerLegH)} rx={p(3.8)} ry={p(1.0)} fill={c.shoe} />
      <ellipse cx={p(hipHW + thighLen - lowerLegW / 2)} cy={p(thighY + thighH + lowerLegH)} rx={p(3.8)} ry={p(1.0)} fill={c.shoe} />

      {/* ── Lower legs ── */}
      <path
        d={`M ${p(-hipHW - thighLen)},${p(thighY + thighH)} L ${p(-hipHW - thighLen + lowerLegW * 2)},${p(thighY + thighH)} L ${p(-hipHW - thighLen + lowerLegW * 2)},${p(thighY + thighH + lowerLegH)} L ${p(-hipHW - thighLen)},${p(thighY + thighH + lowerLegH)} Z`}
        fill={c.suit}
      />
      <path
        d={`M ${p(hipHW + thighLen - lowerLegW * 2)},${p(thighY + thighH)} L ${p(hipHW + thighLen)},${p(thighY + thighH)} L ${p(hipHW + thighLen)},${p(thighY + thighH + lowerLegH)} L ${p(hipHW + thighLen - lowerLegW * 2)},${p(thighY + thighH + lowerLegH)} Z`}
        fill={c.suit}
      />

      {/* ── Thighs ── */}
      <path
        d={`M ${p(-hipHW)},${p(thighY)} L ${p(-hipHW - thighLen)},${p(thighY)} L ${p(-hipHW - thighLen)},${p(thighY + thighH)} L ${p(-hipHW)},${p(thighY + thighH)} Z`}
        fill={c.suit}
      />
      <path
        d={`M ${p(hipHW)},${p(thighY)} L ${p(hipHW + thighLen)},${p(thighY)} L ${p(hipHW + thighLen)},${p(thighY + thighH)} L ${p(hipHW)},${p(thighY + thighH)} Z`}
        fill={c.suit}
      />

      {/* ── Jacket torso ── */}
      <path
        d={`M ${p(-shldHW)},${p(shldY)} L ${p(shldHW)},${p(shldY)} L ${p(waistHW)},${p(waistY)} L ${p(hipHW)},${p(hipY)} L ${p(-hipHW)},${p(hipY)} L ${p(-waistHW)},${p(waistY)} Z`}
        fill={c.suit}
      />
      <path
        d={`M ${p(-2.5)},${p(neckBot)} L ${p(2.5)},${p(neckBot)} L ${p(1.8)},${p(shldY + 12)} L ${p(-1.8)},${p(shldY + 12)} Z`}
        fill={c.shirt}
      />

      {/* ── Arms ── */}
      <path
        d={`M ${p(-shldHW)},${p(shldY)} L ${p(-shldHW - armHW * 2)},${p(shldY)} L ${p(-hipHW - armHW * 1.2)},${p(armBotY)} L ${p(-hipHW)},${p(armBotY)} Z`}
        fill={c.suit}
      />
      <path
        d={`M ${p(shldHW)},${p(shldY)} L ${p(shldHW + armHW * 2)},${p(shldY)} L ${p(hipHW + armHW * 1.2)},${p(armBotY)} L ${p(hipHW)},${p(armBotY)} Z`}
        fill={c.suit}
      />

      {/* ── Hands ── */}
      <ellipse cx={p(-hipHW - armHW * 0.7)} cy={p(armBotY + 2)} rx={p(handHW)} ry={p(1.8)} fill={c.skin} />
      <ellipse cx={p(hipHW + armHW * 0.7)} cy={p(armBotY + 2)} rx={p(handHW)} ry={p(1.8)} fill={c.skin} />

      {/* ── Neck ── */}
      <path
        d={`M ${p(-neckHW)},${p(neckTop)} L ${p(neckHW)},${p(neckTop)} L ${p(neckHW)},${p(neckBot)} L ${p(-neckHW)},${p(neckBot)} Z`}
        fill={c.skin}
      />

      {/* ── Head ── */}
      <ellipse cx={0} cy={p(headCy)} rx={p(headRx)} ry={p(headRy)} fill={c.skin} />
      <ellipse cx={p(-headRx + 0.5)} cy={p(headCy + 1)} rx={p(1.1)} ry={p(1.7)} fill={c.skinDark} />
      <ellipse cx={p(headRx - 0.5)} cy={p(headCy + 1)} rx={p(1.1)} ry={p(1.7)} fill={c.skinDark} />
      <ellipse cx={p(-1.4)} cy={p(headCy - 0.5)} rx={p(0.9)} ry={p(0.65)} fill={c.skinDark} fillOpacity="0.5" />
      <ellipse cx={p(1.4)} cy={p(headCy - 0.5)} rx={p(0.9)} ry={p(0.65)} fill={c.skinDark} fillOpacity="0.5" />
      <path d={`M ${p(-1.4)},${p(headCy + 2.2)} Q 0,${p(headCy + 3.2)} ${p(1.4)},${p(headCy + 2.2)}`} stroke={c.skinDark} strokeWidth={p(0.4)} fill="none" strokeOpacity="0.6" />

      {/* ── Hair ── */}
      <ellipse cx={0} cy={p(hairTop + (hairBot - hairTop) / 2 + 1)} rx={p(headRx + 1.5)} ry={p((hairBot - hairTop) / 2 + 3)} fill={c.hair} />
      <ellipse cx={0} cy={p(hairTop + 1)} rx={p(headRx + 0.5)} ry={p(3)} fill={c.hair} />
      <ellipse cx={0} cy={p(headCy)} rx={p(headRx - 0.2)} ry={p(headRy - 0.3)} fill={c.skin} />
      <ellipse cx={p(-headRx + 0.5)} cy={p(headCy + 1)} rx={p(1.1)} ry={p(1.7)} fill={c.skinDark} />
      <ellipse cx={p(headRx - 0.5)} cy={p(headCy + 1)} rx={p(1.1)} ry={p(1.7)} fill={c.skinDark} />
      <ellipse cx={p(-1.4)} cy={p(headCy - 0.5)} rx={p(0.9)} ry={p(0.65)} fill={c.skinDark} fillOpacity="0.5" />
      <ellipse cx={p(1.4)} cy={p(headCy - 0.5)} rx={p(0.9)} ry={p(0.65)} fill={c.skinDark} fillOpacity="0.5" />
      <path d={`M ${p(-1.4)},${p(headCy + 2.2)} Q 0,${p(headCy + 3.2)} ${p(1.4)},${p(headCy + 2.2)}`} stroke={c.skinDark} strokeWidth={p(0.4)} fill="none" strokeOpacity="0.6" />
    </g>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

interface Props {
  aircraft: ShowroomAircraft;
  personHeightIn?: number;
  onHeightChange?: (h: number) => void;
  showControls?: boolean;
  /** Accepted for backward compatibility — the component uses viewBox + width="100%" instead */
  svgWidth?: number;
  /** Optional CSS class applied to the root div */
  className?: string;
}

type ViewMode = 'standing' | 'seated';
type Gender = 'male' | 'female';

export default function CabinCrossSection({
  aircraft,
  personHeightIn = DEFAULT_HEIGHT_IN,
  onHeightChange,
  showControls = true,
  svgWidth: _svgWidth,
  className,
}: Props) {
  const [viewMode, setViewMode] = useState<ViewMode>('standing');
  const [gender, setGender] = useState<Gender>('male');
  const [localHeight, setLocalHeight] = useState(personHeightIn);

  const heightIn = onHeightChange ? personHeightIn : localHeight;
  const setHeight = onHeightChange ?? setLocalHeight;

  const cabinH = aircraft.cabinHeightIn;
  const cabinW = aircraft.cabinWidthIn;

  const cabinHpx = cabinH * SCALE_PX;
  const cabinWpx = cabinW * SCALE_PX;
  const personHpx = heightIn * SCALE_PX;

  const PAD_TOP = 48;
  const PAD_BOT = 40;
  const PAD_SIDE = 90;

  const drawH = Math.max(cabinHpx, personHpx);
  const svgH = drawH + PAD_TOP + PAD_BOT;
  const svgW = cabinWpx + PAD_SIDE * 2;

  const floorY = PAD_TOP + drawH;
  const ceilY = floorY - cabinHpx;
  const leftWall = PAD_SIDE;
  const rightWall = PAD_SIDE + cabinWpx;
  const centerX = PAD_SIDE + cabinWpx / 2;

  // Curved fuselage envelope (truncated ellipse; illustrative, not OEM geometry)
  const envelope = cabinEnvelope(cabinH, cabinW);
  const envelopePath = crossSectionPath(envelope, SCALE_PX, centerX, floorY);
  const floorHalfPx = (envelope.floorWidthIn / 2) * SCALE_PX;
  const floorLeft = centerX - floorHalfPx;
  const floorWidthPx = floorHalfPx * 2;

  const personFits = heightIn <= cabinH;
  const personTopY = floorY - personHpx;

  // Seated height: head + torso only ≈ 52% of standing
  const seatedHpx = heightIn * 0.52 * SCALE_PX;
  const seatedTopY = floorY - seatedHpx;

  const clipId = `cabin-clip-${aircraft.id}`;

  const dimLineColor = 'hsl(var(--gold))';
  const dimTextColor = 'hsl(var(--navy))';

  return (
    <div className={`space-y-4${className ? ` ${className}` : ''}`}>
      {/* Controls */}
      {showControls && (
        <div className="flex flex-wrap gap-4 items-center">
          <div className="flex-1 min-w-48">
            <label className="block text-xs text-[hsl(var(--muted-foreground))] mb-1">
              Passenger height: <span className="font-medium text-[hsl(var(--navy))]">{inToFtIn(heightIn)}</span>
            </label>
            <input
              type="range"
              min={MIN_HEIGHT_IN}
              max={MAX_HEIGHT_IN}
              value={heightIn}
              onChange={(e) => setHeight(Number(e.target.value))}
              className="w-full accent-[hsl(var(--gold))]"
            />
            <div className="flex justify-between text-xs text-[hsl(var(--muted-foreground))] mt-0.5">
              <span>5 ft</span><span>6 ft 8 in</span>
            </div>
          </div>

          <div className="flex gap-1">
            {(['standing', 'seated'] as ViewMode[]).map((m) => (
              <button
                key={m}
                onClick={() => setViewMode(m)}
                className={`px-3 py-1.5 text-xs rounded border transition-colors ${
                  viewMode === m
                    ? 'bg-[hsl(var(--navy))] text-white border-[hsl(var(--navy))]'
                    : 'bg-white text-[hsl(var(--navy))] border-[hsl(var(--border))] hover:border-[hsl(var(--navy))]'
                }`}
              >
                {m.charAt(0).toUpperCase() + m.slice(1)}
              </button>
            ))}
          </div>

          <div className="flex gap-1">
            {(['male', 'female'] as Gender[]).map((g) => (
              <button
                key={g}
                onClick={() => setGender(g)}
                className={`px-3 py-1.5 text-xs rounded border transition-colors ${
                  gender === g
                    ? 'bg-[hsl(var(--gold))] text-[hsl(var(--accent-foreground))] border-[hsl(var(--gold))]'
                    : 'bg-white text-[hsl(var(--navy))] border-[hsl(var(--border))] hover:border-[hsl(var(--gold))]'
                }`}
              >
                {g.charAt(0).toUpperCase() + g.slice(1)}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Fit warning */}
      {viewMode === 'standing' && !personFits && (
        <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded text-sm text-amber-800">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>
            A passenger {inToFtIn(heightIn)} tall cannot stand upright in this cabin
            (clear height: {inToFtIn(cabinH)}). The figure is clipped at the ceiling.
          </span>
        </div>
      )}

      {/* SVG diagram */}
      <div className="bg-[hsl(var(--ivory))] border border-[hsl(var(--border))] rounded overflow-hidden">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          width="100%"
          aria-label={`Cabin cross-section for ${aircraft.fullName}. Cabin height ${inToFtIn(cabinH)}, width ${inToFtIn(cabinW)}.`}
          role="img"
        >
          <defs>
            <clipPath id={clipId}>
              <path d={envelopePath} />
            </clipPath>
          </defs>

          {/* Cabin envelope — curved fuselage hull (truncated-ellipse approximation) */}
          <path
            d={envelopePath}
            fill="hsl(var(--navy))"
            fillOpacity="0.03"
            stroke="hsl(var(--navy))"
            strokeWidth="1.5"
            strokeDasharray="6 3"
          />

          {/* Flat floor */}
          <rect x={floorLeft} y={floorY} width={floorWidthPx} height={5} fill="hsl(var(--navy))" opacity="0.12" />
          {/* Floor texture lines */}
          {Array.from({ length: Math.floor(floorWidthPx / 18) }, (_, i) => (
            <line
              key={i}
              x1={floorLeft + i * 18 + 9}
              y1={floorY}
              x2={floorLeft + i * 18 + 9}
              y2={floorY + 5}
              stroke="hsl(var(--navy))"
              strokeWidth="0.5"
              strokeOpacity="0.15"
            />
          ))}

          {/* Cabin envelope label */}
          <text
            x={centerX}
            y={ceilY - 10}
            textAnchor="middle"
            fontSize="8"
            fill="hsl(var(--muted-foreground))"
            fontFamily="Inter, sans-serif"
          >
            Dimensional envelope — actual cross-section varies by configuration
          </text>

          {/* Human figure — clipped at cabin ceiling */}
          <g clipPath={`url(#${clipId})`}>
            {viewMode === 'standing' ? (
              gender === 'male'
                ? <StandingMale totalIn={heightIn} x={centerX} y={personTopY} />
                : <StandingFemale totalIn={heightIn} x={centerX} y={personTopY} />
            ) : (
              gender === 'male'
                ? <SeatedMale totalIn={heightIn} x={centerX} seatedFloorY={floorY} />
                : <SeatedFemale totalIn={heightIn} x={centerX} seatedFloorY={floorY} />
            )}
          </g>

          {/* ── Cabin height dimension — right side ── */}
          {(() => {
            const x = rightWall + 22;
            const arrowSize = 4;
            return (
              <g>
                <line x1={x} y1={ceilY} x2={x} y2={floorY} stroke={dimLineColor} strokeWidth="1" />
                <polygon points={`${x},${ceilY} ${x - arrowSize / 2},${ceilY + arrowSize} ${x + arrowSize / 2},${ceilY + arrowSize}`} fill={dimLineColor} />
                <polygon points={`${x},${floorY} ${x - arrowSize / 2},${floorY - arrowSize} ${x + arrowSize / 2},${floorY - arrowSize}`} fill={dimLineColor} />
                <line x1={rightWall} y1={ceilY} x2={x + 4} y2={ceilY} stroke={dimLineColor} strokeWidth="0.8" />
                <line x1={rightWall} y1={floorY} x2={x + 4} y2={floorY} stroke={dimLineColor} strokeWidth="0.8" />
                <text x={x + 8} y={(ceilY + floorY) / 2 + 4} fontSize="10" fill={dimTextColor} fontFamily="Inter, sans-serif" fontWeight="600">
                  {inToFtIn(cabinH)}
                </text>
                <text x={x + 8} y={(ceilY + floorY) / 2 + 16} fontSize="8" fill="hsl(var(--muted-foreground))" fontFamily="Inter, sans-serif">
                  cabin height
                </text>
              </g>
            );
          })()}

          {/* ── Cabin width dimension — bottom ── */}
          {(() => {
            const y = floorY + 20;
            const arrowSize = 4;
            return (
              <g>
                <line x1={leftWall} y1={y} x2={rightWall} y2={y} stroke={dimLineColor} strokeWidth="1" />
                <polygon points={`${leftWall},${y} ${leftWall + arrowSize},${y - arrowSize / 2} ${leftWall + arrowSize},${y + arrowSize / 2}`} fill={dimLineColor} />
                <polygon points={`${rightWall},${y} ${rightWall - arrowSize},${y - arrowSize / 2} ${rightWall - arrowSize},${y + arrowSize / 2}`} fill={dimLineColor} />
                <line x1={leftWall} y1={floorY} x2={leftWall} y2={y + 4} stroke={dimLineColor} strokeWidth="0.8" />
                <line x1={rightWall} y1={floorY} x2={rightWall} y2={y + 4} stroke={dimLineColor} strokeWidth="0.8" />
                <text x={centerX} y={y + 14} textAnchor="middle" fontSize="10" fill={dimTextColor} fontFamily="Inter, sans-serif" fontWeight="600">
                  {inToFtIn(cabinW)}
                </text>
                <text x={centerX} y={y + 26} textAnchor="middle" fontSize="8" fill="hsl(var(--muted-foreground))" fontFamily="Inter, sans-serif">
                  max cabin width
                </text>
              </g>
            );
          })()}

          {/* ── Person height dimension — left side (standing only) ── */}
          {viewMode === 'standing' && (() => {
            const x = leftWall - 22;
            const arrowSize = 4;
            const topY = personTopY;
            const color = personFits ? 'hsl(var(--success))' : 'hsl(var(--destructive))';
            return (
              <g>
                <line x1={x} y1={topY} x2={x} y2={floorY} stroke={color} strokeWidth="1" />
                <polygon points={`${x},${topY} ${x - arrowSize / 2},${topY + arrowSize} ${x + arrowSize / 2},${topY + arrowSize}`} fill={color} />
                <polygon points={`${x},${floorY} ${x - arrowSize / 2},${floorY - arrowSize} ${x + arrowSize / 2},${floorY - arrowSize}`} fill={color} />
                <line x1={x - 4} y1={topY} x2={leftWall} y2={topY} stroke={color} strokeWidth="0.8" />
                <line x1={x - 4} y1={floorY} x2={leftWall} y2={floorY} stroke={color} strokeWidth="0.8" />
                <text x={x - 8} y={(topY + floorY) / 2 + 4} textAnchor="end" fontSize="10" fill={color} fontFamily="Inter, sans-serif" fontWeight="600">
                  {inToFtIn(heightIn)}
                </text>
                <text x={x - 8} y={(topY + floorY) / 2 + 16} textAnchor="end" fontSize="8" fill={color} fontFamily="Inter, sans-serif">
                  {personFits ? 'fits' : 'too tall'}
                </text>
              </g>
            );
          })()}

          {/* ── Seated height dimension — left side (seated only) ── */}
          {viewMode === 'seated' && (() => {
            const x = leftWall - 22;
            const arrowSize = 4;
            return (
              <g>
                <line x1={x} y1={seatedTopY} x2={x} y2={floorY} stroke="hsl(var(--info))" strokeWidth="1" />
                <polygon points={`${x},${seatedTopY} ${x - arrowSize / 2},${seatedTopY + arrowSize} ${x + arrowSize / 2},${seatedTopY + arrowSize}`} fill="hsl(var(--info))" />
                <polygon points={`${x},${floorY} ${x - arrowSize / 2},${floorY - arrowSize} ${x + arrowSize / 2},${floorY - arrowSize}`} fill="hsl(var(--info))" />
                <line x1={x - 4} y1={seatedTopY} x2={leftWall} y2={seatedTopY} stroke="hsl(var(--info))" strokeWidth="0.8" />
                <line x1={x - 4} y1={floorY} x2={leftWall} y2={floorY} stroke="hsl(var(--info))" strokeWidth="0.8" />
                <text x={x - 8} y={(seatedTopY + floorY) / 2 + 4} textAnchor="end" fontSize="10" fill="hsl(var(--info))" fontFamily="Inter, sans-serif" fontWeight="600">
                  {inToFtIn(Math.round(heightIn * 0.52))}
                </text>
                <text x={x - 8} y={(seatedTopY + floorY) / 2 + 16} textAnchor="end" fontSize="8" fill="hsl(var(--info))" fontFamily="Inter, sans-serif">
                  seated
                </text>
              </g>
            );
          })()}
        </svg>
      </div>

      {/* Disclaimer */}
      <div className="flex items-start gap-2 text-xs text-[hsl(var(--muted-foreground))]">
        <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
        <span>
          Schematic diagram only. The curved envelope is an illustrative truncated-ellipse
          approximation — not authenticated manufacturer cross-section geometry, which varies by
          aircraft type and configuration. Height and maximum width from manufacturer published
          specifications; see {aircraft.dimensionNote}. Not an engineering drawing.
        </span>
      </div>
    </div>
  );
}

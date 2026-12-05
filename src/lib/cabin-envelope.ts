/**
 * Curved cabin envelope geometry — truncated-ellipse approximation.
 *
 * Models the cabin cross-section as an ellipse truncated by a flat floor:
 * maximum height at the aisle centreline, maximum width at the widest point,
 * and a flat floor narrower than the maximum width. With `floorWidthIn`
 * equal to `widthIn` the model reduces exactly to the full semi-ellipse used
 * by the standalone CTO cabin engine (`standalone/cabin-engine/geometry.mjs`),
 * whose clearance/validation semantics this module adopts.
 *
 * All dimensions are inches. The envelope is ILLUSTRATIVE — it is not
 * authenticated OEM cross-section geometry and is not a fit or safety claim.
 */

/**
 * Default flat-floor width as a fraction of maximum cabin width.
 * Illustrative assumption used when no per-aircraft floor width is published.
 */
export const DEFAULT_FLOOR_FRACTION = 0.7;

export interface CabinEnvelope {
  /** Maximum cabin height at the centreline (in). */
  heightIn: number;
  /** Maximum cabin width at the widest point (in). */
  widthIn: number;
  /** Flat floor width (in); the usable standing span. */
  floorWidthIn: number;
  /** Horizontal semi-axis of the ellipse (in). */
  semiWidthIn: number;
  /** Vertical semi-axis of the ellipse (in). */
  semiHeightIn: number;
  /** Height of the widest point above the floor (in). */
  widestHeightIn: number;
}

export interface EnvelopeClearance {
  /** Local ceiling height above the floor at the given offset (in). */
  localHeightIn: number;
  /** Local ceiling height minus passenger stature (in); negative when too tall. */
  clearanceIn: number;
  /** Whether the passenger can stand upright at this offset. */
  upright: boolean;
  /** Always true — this is an illustrative envelope, not OEM geometry. */
  illustrative: true;
}

function assertFinite(values: Record<string, number>): void {
  for (const [key, value] of Object.entries(values)) {
    if (!Number.isFinite(value)) throw new TypeError(`${key} must be finite`);
  }
}

/**
 * Build a truncated-ellipse cabin envelope.
 *
 * The ellipse is chosen so that its top is at `heightIn`, its widest point is
 * `widthIn`, and it passes through the flat-floor corners at
 * `±floorWidthIn / 2`. Closed form: with k = floorWidth / width and
 * r = √(1 − k²), the widest point sits at h·r / (1 + r) above the floor.
 */
export function cabinEnvelope(
  heightIn: number,
  widthIn: number,
  floorWidthIn: number = widthIn * DEFAULT_FLOOR_FRACTION,
): CabinEnvelope {
  assertFinite({ heightIn, widthIn, floorWidthIn });
  if (heightIn <= 0 || widthIn <= 0 || floorWidthIn <= 0) {
    throw new RangeError('Positive dimensions required');
  }
  if (floorWidthIn > widthIn) {
    throw new RangeError('Floor width cannot exceed maximum cabin width');
  }
  const k = floorWidthIn / widthIn;
  const r = Math.sqrt(Math.max(0, 1 - k * k));
  const widestHeightIn = (heightIn * r) / (1 + r);
  return {
    heightIn,
    widthIn,
    floorWidthIn,
    semiWidthIn: widthIn / 2,
    semiHeightIn: heightIn - widestHeightIn,
    widestHeightIn,
  };
}

/** Ceiling height above the floor at a lateral offset from the centreline. */
export function ceilingHeightAt(envelope: CabinEnvelope, lateralOffsetIn: number): number {
  assertFinite({ lateralOffsetIn });
  if (Math.abs(lateralOffsetIn) > envelope.semiWidthIn) {
    throw new RangeError('Outside cabin envelope');
  }
  const t = lateralOffsetIn / envelope.semiWidthIn;
  return envelope.widestHeightIn + envelope.semiHeightIn * Math.sqrt(Math.max(0, 1 - t * t));
}

/**
 * Standing clearance at a lateral offset. Offsets are restricted to the flat
 * floor span, since a passenger cannot stand on the curved lower hull.
 */
export function clearanceAt(
  envelope: CabinEnvelope,
  passengerHeightIn: number,
  lateralOffsetIn = 0,
): EnvelopeClearance {
  assertFinite({ passengerHeightIn, lateralOffsetIn });
  if (passengerHeightIn <= 0) throw new RangeError('Positive dimensions required');
  if (Math.abs(lateralOffsetIn) > envelope.floorWidthIn / 2) {
    throw new RangeError('Outside usable floor');
  }
  const localHeightIn = ceilingHeightAt(envelope, lateralOffsetIn);
  return {
    localHeightIn,
    clearanceIn: localHeightIn - passengerHeightIn,
    upright: localHeightIn >= passengerHeightIn,
    illustrative: true,
  };
}

/**
 * SVG path for the envelope outline at a given pixel scale: the elliptical
 * hull from the left floor corner over the ceiling to the right floor corner,
 * closed along the flat floor. `centerX`/`floorY` are SVG pixel coordinates.
 */
export function crossSectionPath(
  envelope: CabinEnvelope,
  scalePx: number,
  centerX: number,
  floorY: number,
): string {
  assertFinite({ scalePx, centerX, floorY });
  if (scalePx <= 0) throw new RangeError('Positive scale required');
  const floorHalf = (envelope.floorWidthIn / 2) * scalePx;
  const rx = envelope.semiWidthIn * scalePx;
  const ry = envelope.semiHeightIn * scalePx;
  const left = centerX - floorHalf;
  const right = centerX + floorHalf;
  // Floor corners sit below the ellipse centre, so the over-the-top arc is the
  // large arc; sweep=1 traverses it clockwise in SVG screen coordinates.
  return `M ${left} ${floorY} A ${rx} ${ry} 0 1 1 ${right} ${floorY} Z`;
}

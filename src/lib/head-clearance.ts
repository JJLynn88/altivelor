/**
 * Head-clearance geometry. Standing clearance uses the audited maximum cabin height (aisle centreline), so it is the
 * best case; it falls toward the sidewalls. Seated clearance is an estimate from average body proportions and a typical
 * seat height, and is labelled as such. Neither is a manufacturer fit claim.
 */
export const MIN_HEIGHT_IN = 58;
export const MAX_HEIGHT_IN = 82;
export const SEAT_HEIGHT_IN = 18;
export const SITTING_HEIGHT_RATIO = 0.52;

export interface Clearance { standingIn: number; seatedIn: number; canStand: boolean }

export function clearance(cabinHeightIn: number, statureIn: number): Clearance {
  const standingIn = Math.round((cabinHeightIn - statureIn) * 10) / 10;
  const seatedHeadTop = SEAT_HEIGHT_IN + statureIn * SITTING_HEIGHT_RATIO;
  return { standingIn, seatedIn: Math.round((cabinHeightIn - seatedHeadTop) * 10) / 10, canStand: standingIn >= 0 };
}

export const formatInches = (inches: number): string => {
  const abs = Math.abs(inches);
  const ft = Math.floor(abs / 12);
  const rest = Math.round((abs - ft * 12) * 10) / 10;
  const text = ft > 0 ? `${ft} ft ${rest} in` : `${rest} in`;
  return inches < 0 ? `−${text}` : text;
};

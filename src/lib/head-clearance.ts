/**
 * Head-clearance geometry. Standing clearance uses the audited maximum cabin height (aisle centreline), so it is the
 * best case; it falls toward the sidewalls. Seated clearance is an estimate from average body proportions and a typical
 * seat height, and is labelled as such. Neither is a manufacturer fit claim.
 */
export const MIN_HEIGHT_IN = 54;
export const MAX_HEIGHT_IN = 84;
export const SEAT_HEIGHT_IN = 18;
export const SITTING_HEIGHT_RATIO = 0.52;

export type Sex = 'male' | 'female';

/** Adult segment ratios to stature (ANSUR-style averages). Representative figures, not individual measurements. */
export interface Proportions { sitting: number; head: number; shoulder: number; hip: number; kneeHeight: number; buttockKnee: number; arm: number }
export const PROPORTIONS: Record<Sex, Proportions> = {
  male: { sitting: 0.52, head: 0.13, shoulder: 0.26, hip: 0.19, kneeHeight: 0.3, buttockKnee: 0.32, arm: 0.44 },
  female: { sitting: 0.53, head: 0.13, shoulder: 0.23, hip: 0.2, kneeHeight: 0.29, buttockKnee: 0.31, arm: 0.43 },
};

export interface Clearance { standingIn: number; seatedIn: number; canStand: boolean; kneeToCeilingIn: number; buttockKneeIn: number }

const round1 = (v: number): number => Math.round(v * 10) / 10;

export function clearance(cabinHeightIn: number, statureIn: number, sex: Sex = 'male'): Clearance {
  const p = PROPORTIONS[sex];
  const standingIn = round1(cabinHeightIn - statureIn);
  const seatedHeadTop = SEAT_HEIGHT_IN + statureIn * p.sitting;
  return {
    standingIn,
    seatedIn: round1(cabinHeightIn - seatedHeadTop),
    canStand: standingIn >= 0,
    kneeToCeilingIn: round1(cabinHeightIn - (SEAT_HEIGHT_IN + statureIn * p.kneeHeight)),
    // Seat-back to kneecap depth: the minimum seat pitch space the knees need before any seat structure.
    buttockKneeIn: round1(statureIn * p.buttockKnee),
  };
}

export const formatInches = (inches: number): string => {
  const abs = Math.abs(inches);
  const ft = Math.floor(abs / 12);
  const rest = Math.round((abs - ft * 12) * 10) / 10;
  const text = ft > 0 ? `${ft} ft ${rest} in` : `${rest} in`;
  return inches < 0 ? `−${text}` : text;
};

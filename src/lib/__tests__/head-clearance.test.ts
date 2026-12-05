import { describe, expect, it } from 'vitest';
import { clearance, formatInches, MAX_HEIGHT_IN, MIN_HEIGHT_IN, PROPORTIONS } from '../head-clearance';

describe('head clearance', () => {
  it('computes standing headroom from the audited cabin height', () => {
    expect(clearance(75, 70)).toMatchObject({ standingIn: 5, canStand: true });
    expect(clearance(57, 70)).toMatchObject({ standingIn: -13, canStand: false });
  });
  it('estimates seated clearance from seat height and sitting-height ratio', () => {
    expect(clearance(57, 70).seatedIn).toBeCloseTo(57 - (18 + 70 * 0.52), 1);
  });
  it('covers 4 ft 6 in to 7 ft', () => {
    expect([MIN_HEIGHT_IN, MAX_HEIGHT_IN]).toEqual([54, 84]);
  });
  it('uses sex-specific proportions without rescaling stature', () => {
    const male = clearance(60, 70, 'male');
    const female = clearance(60, 70, 'female');
    expect(male.standingIn).toBe(female.standingIn);
    expect(female.seatedIn).toBeLessThan(male.seatedIn);
    expect(female.buttockKneeIn).toBeCloseTo(70 * PROPORTIONS.female.buttockKnee, 1);
  });
  it('reports a person taller than the cabin as unable to stand', () => {
    expect(clearance(77, 84).canStand).toBe(false);
  });
  it('formats feet and inches including negatives', () => {
    expect(formatInches(75)).toBe('6 ft 3 in');
    expect(formatInches(-13)).toBe('−1 ft 1 in');
  });
});

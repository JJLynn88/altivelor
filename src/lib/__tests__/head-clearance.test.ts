import { describe, expect, it } from 'vitest';
import { clearance, formatInches } from '../head-clearance';

describe('head clearance', () => {
  it('computes standing headroom from the audited cabin height', () => {
    expect(clearance(75, 70)).toMatchObject({ standingIn: 5, canStand: true });
    expect(clearance(57, 70)).toMatchObject({ standingIn: -13, canStand: false });
  });
  it('estimates seated clearance from seat height and sitting-height ratio', () => {
    expect(clearance(57, 70).seatedIn).toBeCloseTo(57 - (18 + 70 * 0.52), 1);
  });
  it('formats feet and inches including negatives', () => {
    expect(formatInches(75)).toBe('6 ft 3 in');
    expect(formatInches(-13)).toBe('−1 ft 1 in');
  });
});

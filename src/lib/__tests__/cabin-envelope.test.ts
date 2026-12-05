import { describe, expect, it } from 'vitest';
import {
  DEFAULT_FLOOR_FRACTION,
  cabinEnvelope,
  ceilingHeightAt,
  clearanceAt,
  crossSectionPath,
} from '../cabin-envelope';

describe('cabinEnvelope', () => {
  it('keeps the published maximum height at the centreline', () => {
    const env = cabinEnvelope(75, 98);
    expect(ceilingHeightAt(env, 0)).toBeCloseTo(75, 10);
    expect(env.widestHeightIn + env.semiHeightIn).toBeCloseTo(75, 10);
  });

  it('reduces exactly to the CTO full semi-ellipse when floor width equals max width', () => {
    // standalone/cabin-engine/geometry.mjs: localHeight = H·√(1 − (2x/W)²)
    const env = cabinEnvelope(75, 98, 98);
    expect(env.widestHeightIn).toBe(0);
    for (const offset of [0, 10, 20, 49]) {
      const cto = 75 * Math.sqrt(Math.max(0, 1 - (2 * offset / 98) ** 2));
      expect(ceilingHeightAt(env, offset)).toBeCloseTo(cto, 10);
    }
  });

  it('retains realistic sidewall height at the flat-floor edge (unlike the full ellipse)', () => {
    const env = cabinEnvelope(57, 54); // King Air 360 published envelope
    const atFloorEdge = ceilingHeightAt(env, env.floorWidthIn / 2);
    const fullEllipse = 57 * Math.sqrt(1 - DEFAULT_FLOOR_FRACTION ** 2);
    expect(atFloorEdge).toBeGreaterThan(fullEllipse);
    expect(atFloorEdge).toBeGreaterThan(0.8 * 57);
  });

  it('never yields less clearance than the full-ellipse model over the usable floor', () => {
    const env = cabinEnvelope(72, 77); // Citation Latitude published envelope
    for (const offset of [0, 8, 16, 24, env.floorWidthIn / 2]) {
      const fullEllipse = 72 * Math.sqrt(Math.max(0, 1 - (2 * offset / 77) ** 2));
      expect(ceilingHeightAt(env, offset)).toBeGreaterThanOrEqual(fullEllipse - 1e-9);
    }
  });

  it('is symmetric about the centreline', () => {
    const env = cabinEnvelope(75, 98);
    expect(ceilingHeightAt(env, 18)).toBeCloseTo(ceilingHeightAt(env, -18), 10);
  });

  it('rejects invalid dimensions', () => {
    expect(() => cabinEnvelope(0, 98)).toThrow(RangeError);
    expect(() => cabinEnvelope(75, -1)).toThrow(RangeError);
    expect(() => cabinEnvelope(75, 98, 99)).toThrow(RangeError);
    expect(() => cabinEnvelope(Number.NaN, 98)).toThrow(TypeError);
  });
});

describe('clearanceAt', () => {
  it('reports centreline clearance against the published height', () => {
    const result = clearanceAt(cabinEnvelope(75, 98), 70);
    expect(result.clearanceIn).toBeCloseTo(5, 10);
    expect(result.upright).toBe(true);
    expect(result.illustrative).toBe(true);
  });

  it('flags a passenger taller than the cabin as unable to stand', () => {
    const result = clearanceAt(cabinEnvelope(57, 54), 70);
    expect(result.upright).toBe(false);
    expect(result.clearanceIn).toBeLessThan(0);
  });

  it('restricts standing offsets to the flat floor', () => {
    const env = cabinEnvelope(75, 98);
    expect(() => clearanceAt(env, 70, env.floorWidthIn / 2 + 1)).toThrow(RangeError);
    expect(() => clearanceAt(env, 0)).toThrow(RangeError);
    expect(() => clearanceAt(env, Number.POSITIVE_INFINITY)).toThrow(TypeError);
  });
});

describe('crossSectionPath', () => {
  it('spans the flat floor and arcs with the ellipse semi-axes', () => {
    const env = cabinEnvelope(75, 98);
    const path = crossSectionPath(env, 2, 200, 300);
    const floorHalfPx = env.floorWidthIn; // (floorWidthIn / 2) * 2px
    expect(path).toBe(
      `M ${200 - floorHalfPx} 300 A ${env.semiWidthIn * 2} ${env.semiHeightIn * 2} 0 1 1 ${200 + floorHalfPx} 300 Z`,
    );
  });

  it('rejects a non-positive scale', () => {
    expect(() => crossSectionPath(cabinEnvelope(75, 98), 0, 0, 0)).toThrow(RangeError);
  });
});

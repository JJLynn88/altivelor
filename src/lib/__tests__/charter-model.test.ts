/**
 * Tests for charter-model.ts
 * Covers: charter revenue, operator fees, repositioning, net contribution,
 * profile selection, edge cases (zero utilization, negative contribution)
 */
import { describe, it, expect } from 'vitest';
import {
  calculateCharter,
  defaultCharterInputs,
  CHARTER_AIRCRAFT_PROFILES,
  buildScenarios,
  calculateScenarioResults,
  fmtUsd,
  fmtPct,
} from '../charter-model';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getProfile(id: string) {
  const p = CHARTER_AIRCRAFT_PROFILES.find(a => a.id === id);
  if (!p) throw new Error(`Charter profile not found: ${id}`);
  return p;
}

// ─── CHARTER_AIRCRAFT_PROFILES ────────────────────────────────────────────────

describe('CHARTER_AIRCRAFT_PROFILES', () => {
  it('contains at least 4 profiles', () => {
    expect(CHARTER_AIRCRAFT_PROFILES.length).toBeGreaterThanOrEqual(4);
  });

  it('every profile has required fields', () => {
    for (const p of CHARTER_AIRCRAFT_PROFILES) {
      expect(p.id).toBeTruthy();
      expect(p.name).toBeTruthy();
      expect(p.typicalCharterRatePerHour).toBeGreaterThan(0);
      expect(p.fuelBurnGph).toBeGreaterThan(0);
      expect(p.typicalOperatorRevShare).toBeGreaterThan(0);
      expect(p.typicalOperatorRevShare).toBeLessThan(100);
    }
  });

  it('contains super-midsize profile', () => {
    expect(CHARTER_AIRCRAFT_PROFILES.some(p => p.id === 'super-midsize')).toBe(true);
  });

  it('ultra-long-range profile has higher charter rate than light profile', () => {
    const light = getProfile('light');
    const ultraLong = CHARTER_AIRCRAFT_PROFILES.find(p =>
      p.id === 'ultra-long' || p.id === 'ultra-long-range' || p.category === 'ultra-long-range'
    );
    if (ultraLong) {
      expect(ultraLong.typicalCharterRatePerHour).toBeGreaterThan(light.typicalCharterRatePerHour);
    }
  });
});

// ─── defaultCharterInputs ─────────────────────────────────────────────────────

describe('defaultCharterInputs', () => {
  it('returns inputs with charter rate matching profile', () => {
    const profile = getProfile('super-midsize');
    const inputs = defaultCharterInputs(profile);
    expect(inputs.averageCharterRatePerHour).toBe(profile.typicalCharterRatePerHour);
  });

  it('uses provided annual personal hours', () => {
    const profile = getProfile('super-midsize');
    const inputs = defaultCharterInputs(profile, 300);
    expect(inputs.annualPersonalHours).toBe(300);
  });

  it('defaults to 200 personal hours when not specified', () => {
    const profile = getProfile('light');
    const inputs = defaultCharterInputs(profile);
    expect(inputs.annualPersonalHours).toBe(200);
  });
});

// ─── calculateCharter — revenue ───────────────────────────────────────────────

describe('calculateCharter — revenue', () => {
  it('gross charter revenue equals hours × rate', () => {
    const profile = getProfile('super-midsize');
    const inputs = defaultCharterInputs(profile);
    const results = calculateCharter(inputs);
    const expected = inputs.annualBillableCharterHours * inputs.averageCharterRatePerHour;
    expect(results.grossCharterRevenue).toBeCloseTo(expected, -2);
  });

  it('operator rev share is correct percentage of gross revenue', () => {
    const profile = getProfile('super-midsize');
    const inputs = defaultCharterInputs(profile);
    const results = calculateCharter(inputs);
    const expectedShare = results.grossCharterRevenue * (inputs.charterOperatorRevSharePct / 100);
    expect(results.operatorRevShare).toBeCloseTo(expectedShare, -2);
  });

  it('net revenue to owner equals gross minus operator share', () => {
    const profile = getProfile('super-midsize');
    const inputs = defaultCharterInputs(profile);
    const results = calculateCharter(inputs);
    expect(results.netRevenueToOwner).toBeCloseTo(
      results.grossCharterRevenue - results.operatorRevShare,
      -2
    );
  });
});

// ─── calculateCharter — costs ─────────────────────────────────────────────────

describe('calculateCharter — costs', () => {
  it('management fees equal monthly fee × 12', () => {
    const profile = getProfile('super-midsize');
    const inputs = defaultCharterInputs(profile);
    const results = calculateCharter(inputs);
    expect(results.managementFees).toBeCloseTo(
      inputs.aircraftManagementFeePerMonth * 12,
      -2
    );
  });

  it('fuel costs scale with charter hours', () => {
    const profile = getProfile('super-midsize');
    const inputs100 = defaultCharterInputs(profile);
    inputs100.annualBillableCharterHours = 100;
    const inputs200 = defaultCharterInputs(profile);
    inputs200.annualBillableCharterHours = 200;

    const r100 = calculateCharter(inputs100);
    const r200 = calculateCharter(inputs200);

    // Fuel costs at 200 hours should be approximately double 100 hours
    expect(r200.fuelCosts).toBeGreaterThan(r100.fuelCosts);
  });

  it('repositioning costs are positive when repositioning hours > 0', () => {
    const profile = getProfile('super-midsize');
    const inputs = defaultCharterInputs(profile);
    inputs.repositioningFlightHoursPerYear = 30;
    const results = calculateCharter(inputs);
    expect(results.repositioningCosts).toBeGreaterThan(0);
  });

  it('repositioning costs are zero when repositioning hours = 0', () => {
    const profile = getProfile('super-midsize');
    const inputs = defaultCharterInputs(profile);
    inputs.repositioningFlightHoursPerYear = 0;
    const results = calculateCharter(inputs);
    expect(results.repositioningCosts).toBe(0);
  });
});

// ─── calculateCharter — zero utilization ─────────────────────────────────────

describe('calculateCharter — zero utilization', () => {
  it('zero charter hours produces zero gross revenue', () => {
    const profile = getProfile('super-midsize');
    const inputs = defaultCharterInputs(profile);
    inputs.annualBillableCharterHours = 0;
    const results = calculateCharter(inputs);
    expect(results.grossCharterRevenue).toBe(0);
  });

  it('zero charter hours produces negative net contribution (costs remain)', () => {
    const profile = getProfile('super-midsize');
    const inputs = defaultCharterInputs(profile);
    inputs.annualBillableCharterHours = 0;
    const results = calculateCharter(inputs);
    // Management fees and other fixed costs still apply
    expect(results.netCharterContribution).toBeLessThan(0);
  });
});

// ─── calculateCharter — net contribution ─────────────────────────────────────

describe('calculateCharter — net contribution', () => {
  it('net contribution equals net revenue minus total incremental costs', () => {
    const profile = getProfile('super-midsize');
    const inputs = defaultCharterInputs(profile);
    const results = calculateCharter(inputs);
    expect(results.netCharterContribution).toBeCloseTo(
      results.netRevenueToOwner - results.totalIncrementalCosts,
      -2
    );
  });

  it('high charter utilization produces positive net contribution', () => {
    const profile = getProfile('super-midsize');
    const inputs = defaultCharterInputs(profile);
    inputs.annualBillableCharterHours = 400;
    const results = calculateCharter(inputs);
    expect(results.netCharterContribution).toBeGreaterThan(0);
  });

  it('gross revenue per hour equals charter rate', () => {
    const profile = getProfile('super-midsize');
    const inputs = defaultCharterInputs(profile);
    const results = calculateCharter(inputs);
    expect(results.grossRevenuePerHour).toBeCloseTo(inputs.averageCharterRatePerHour, -2);
  });

  it('total hours flown includes personal, charter, and repositioning', () => {
    const profile = getProfile('super-midsize');
    const inputs = defaultCharterInputs(profile);
    const results = calculateCharter(inputs);
    const expectedTotal =
      inputs.annualPersonalHours +
      inputs.annualBillableCharterHours +
      inputs.repositioningFlightHoursPerYear;
    expect(results.totalHoursFlown).toBe(expectedTotal);
  });
});

// ─── buildScenarios ───────────────────────────────────────────────────────────

describe('buildScenarios', () => {
  it('returns conservative, moderate, and aggressive scenarios', () => {
    const profile = getProfile('super-midsize');
    const baseInputs = defaultCharterInputs(profile);
    const scenarios = buildScenarios(baseInputs);
    expect(scenarios.conservative).toBeDefined();
    expect(scenarios.moderate).toBeDefined();
    expect(scenarios.aggressive).toBeDefined();
  });

  it('scenarios have different charter hour counts', () => {
    const profile = getProfile('super-midsize');
    const baseInputs = defaultCharterInputs(profile);
    const scenarios = buildScenarios(baseInputs);
    const hours = [
      scenarios.conservative.annualBillableCharterHours,
      scenarios.moderate.annualBillableCharterHours,
      scenarios.aggressive.annualBillableCharterHours,
    ];
    const unique = new Set(hours);
    expect(unique.size).toBeGreaterThan(1);
  });

  it('aggressive scenario has more hours than conservative', () => {
    const profile = getProfile('super-midsize');
    const baseInputs = defaultCharterInputs(profile);
    const scenarios = buildScenarios(baseInputs);
    expect(scenarios.aggressive.annualBillableCharterHours).toBeGreaterThan(
      scenarios.conservative.annualBillableCharterHours
    );
  });
});

// ─── calculateScenarioResults ─────────────────────────────────────────────────

describe('calculateScenarioResults', () => {
  it('returns results for a given scenario', () => {
    const profile = getProfile('super-midsize');
    const baseInputs = defaultCharterInputs(profile);
    const scenarios = buildScenarios(baseInputs);
    const results = calculateScenarioResults(baseInputs, scenarios.moderate);
    expect(results).toBeDefined();
    expect(results.grossCharterRevenue).toBeGreaterThan(0);
  });

  it('aggressive scenario produces higher gross revenue than conservative', () => {
    const profile = getProfile('super-midsize');
    const baseInputs = defaultCharterInputs(profile);
    const scenarios = buildScenarios(baseInputs);
    const conservativeResults = calculateScenarioResults(baseInputs, scenarios.conservative);
    const aggressiveResults = calculateScenarioResults(baseInputs, scenarios.aggressive);
    expect(aggressiveResults.grossCharterRevenue).toBeGreaterThan(
      conservativeResults.grossCharterRevenue
    );
  });
});

// ─── fmtUsd / fmtPct ─────────────────────────────────────────────────────────

describe('charter fmtUsd', () => {
  it('formats a number as USD string', () => {
    const result = fmtUsd(500_000);
    expect(typeof result).toBe('string');
    expect(result.length).toBeGreaterThan(0);
  });
});

describe('charter fmtPct', () => {
  it('formats a percentage', () => {
    const result = fmtPct(18);
    expect(typeof result).toBe('string');
    expect(result).toContain('18');
  });
});

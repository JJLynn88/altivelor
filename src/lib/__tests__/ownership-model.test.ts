/**
 * Tests for ownership-model.ts
 * Covers: acquisition costs, crew, insurance, hangar, operating, depreciation,
 * financing, hourly costs, multi-year projections, edge cases
 */
import { describe, it, expect } from 'vitest';
import {
  calculateOwnership,
  defaultInputsForProfile,
  AIRCRAFT_PROFILES,
  fmtUsd,
  fmtPct,
  OWNERSHIP_VALUE_STATUS,
} from '../ownership-model';

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Get a profile by id, throw if not found */
function getProfile(id: string) {
  const p = AIRCRAFT_PROFILES.find(a => a.id === id);
  if (!p) throw new Error(`Profile not found: ${id}`);
  return p;
}

// ─── AIRCRAFT_PROFILES ────────────────────────────────────────────────────────

describe('AIRCRAFT_PROFILES', () => {
  it('contains at least 9 profiles', () => {
    expect(AIRCRAFT_PROFILES.length).toBeGreaterThanOrEqual(9);
  });

  it('every profile has required numeric fields', () => {
    for (const p of AIRCRAFT_PROFILES) {
      expect(p.id).toBeTruthy();
      expect(p.name).toBeTruthy();
      expect(p.newListPriceUsd).toBeGreaterThan(0);
      expect(p.preOwnedPriceUsd).toBeGreaterThan(0);
      expect(p.fuelBurnGph).toBeGreaterThan(0);
      expect(p.depreciationRatePct).toBeGreaterThan(0);
    }
  });

  it('pre-owned price is less than new list price for all profiles', () => {
    for (const p of AIRCRAFT_PROFILES) {
      expect(p.preOwnedPriceUsd).toBeLessThan(p.newListPriceUsd);
    }
  });

  it('contains challenger-3500 profile', () => {
    expect(AIRCRAFT_PROFILES.some(p => p.id === 'challenger-3500')).toBe(true);
  });

  it('contains g700 profile', () => {
    expect(AIRCRAFT_PROFILES.some(p => p.id === 'g700')).toBe(true);
  });
});

// ─── defaultInputsForProfile ──────────────────────────────────────────────────

describe('defaultInputsForProfile', () => {
  it('returns inputs with purchase price matching profile pre-owned price', () => {
    const profile = getProfile('challenger-3500');
    const inputs = defaultInputsForProfile(profile);
    expect(inputs.acquisition.purchasePriceUsd).toBe(profile.preOwnedPriceUsd);
  });

  it('uses provided annual hours', () => {
    const profile = getProfile('g700');
    const inputs = defaultInputsForProfile(profile, 400);
    expect(inputs.operating.annualFlightHours).toBe(400);
  });

  it('defaults to 300 annual hours when not specified', () => {
    const profile = getProfile('citation-latitude');
    const inputs = defaultInputsForProfile(profile);
    expect(inputs.operating.annualFlightHours).toBe(300);
  });
});

// ─── calculateOwnership — acquisition costs ───────────────────────────────────

describe('ownership value provenance', () => {
  it('keeps verified, user, estimate, and profile values distinct', () => {
    expect(OWNERSHIP_VALUE_STATUS.verified).toBe('Verified quotation');
    expect(OWNERSHIP_VALUE_STATUS.user).toBe('Customer-entered assumption');
    expect(OWNERSHIP_VALUE_STATUS.estimate).toBe('Illustrative estimate');
    expect(OWNERSHIP_VALUE_STATUS.profile).toBe('Profile default — not manufacturer-verified');
  });

  it('does not label profile defaults or estimates as verified', () => {
    expect(OWNERSHIP_VALUE_STATUS.profile).not.toContain('Verified');
    expect(OWNERSHIP_VALUE_STATUS.estimate).not.toContain('Verified');
  });
});

describe('calculateOwnership — acquisition costs', () => {
  it('total acquisition cost includes purchase price, commission, taxes, and fees', () => {
    const profile = getProfile('challenger-3500');
    const inputs = defaultInputsForProfile(profile);
    const results = calculateOwnership(inputs);

    // Total must be >= purchase price
    expect(results.acquisition.totalAcquisitionCost).toBeGreaterThan(
      inputs.acquisition.purchasePriceUsd
    );
  });

  it('commission is calculated as percentage of purchase price', () => {
    const profile = getProfile('challenger-3500');
    const inputs = defaultInputsForProfile(profile);
    // Default commission is 2.5%
    const expectedCommission = inputs.acquisition.purchasePriceUsd * 0.025;
    const results = calculateOwnership(inputs);
    expect(results.acquisition.commission).toBeCloseTo(expectedCommission, -2);
  });

  it('zero financing produces zero monthly payment and zero loan amount', () => {
    const profile = getProfile('citation-latitude');
    const inputs = defaultInputsForProfile(profile);
    inputs.acquisition.financingPct = 0;
    const results = calculateOwnership(inputs);
    expect(results.acquisition.loanAmount).toBe(0);
    expect(results.acquisition.monthlyPayment).toBe(0);
  });

  it('100% financing produces loan equal to total acquisition cost', () => {
    const profile = getProfile('citation-latitude');
    const inputs = defaultInputsForProfile(profile);
    inputs.acquisition.financingPct = 100;
    const results = calculateOwnership(inputs);
    expect(results.acquisition.loanAmount).toBeCloseTo(results.acquisition.totalAcquisitionCost, -2);
  });

  it('annual debt service is 12 × monthly payment', () => {
    const profile = getProfile('g500');
    const inputs = defaultInputsForProfile(profile);
    const results = calculateOwnership(inputs);
    expect(results.annualDebtService).toBeCloseTo(
      results.acquisition.monthlyPayment * 12,
      -2
    );
  });
});

// ─── calculateOwnership — crew costs ─────────────────────────────────────────

describe('calculateOwnership — crew costs', () => {
  it('total crew cost includes salary, benefits, and training', () => {
    const profile = getProfile('g700');
    const inputs = defaultInputsForProfile(profile);
    const results = calculateOwnership(inputs);
    expect(results.crew.totalCrewCost).toBeGreaterThan(0);
    expect(results.crew.totalCrewCost).toBeGreaterThan(
      inputs.crew.captainSalaryUsd
    );
  });

  it('crew cost is zero when salaries are set to zero', () => {
    const profile = getProfile('citation-latitude');
    const inputs = defaultInputsForProfile(profile);
    inputs.crew.captainSalaryUsd = 0;
    inputs.crew.firstOfficerSalaryUsd = 0;
    inputs.crew.benefitsRatePct = 0;
    inputs.crew.payrollTaxRatePct = 0;
    inputs.crew.recurrentTrainingPerCrewUsd = 0;
    inputs.crew.flightAttendantSalaryUsd = 0;
    inputs.crew.contractCrewCostPerYear = 0;
    inputs.crew.travelAccommodationPerYear = 0;
    const results = calculateOwnership(inputs);
    expect(results.crew.totalCrewCost).toBe(0);
  });
});

// ─── calculateOwnership — operating costs ────────────────────────────────────

describe('calculateOwnership — operating costs', () => {
  it('fuel cost scales with annual flight hours', () => {
    const profile = getProfile('challenger-3500');
    const inputs200 = defaultInputsForProfile(profile, 200);
    const inputs400 = defaultInputsForProfile(profile, 400);
    const r200 = calculateOwnership(inputs200);
    const r400 = calculateOwnership(inputs400);
    // Fuel cost at 400 hours should be approximately double 200 hours
    expect(r400.operating.fuelCost).toBeCloseTo(r200.operating.fuelCost * 2, -3);
  });

  it('zero flight hours produces zero variable costs', () => {
    const profile = getProfile('citation-latitude');
    const inputs = defaultInputsForProfile(profile);
    inputs.operating.annualFlightHours = 0;
    const results = calculateOwnership(inputs);
    expect(results.operating.fuelCost).toBe(0);
    expect(results.operating.engineReserves).toBe(0);
    expect(results.operating.airframeReserves).toBe(0);
  });

  it('dry hourly cost is less than wet hourly cost', () => {
    const profile = getProfile('g700');
    const inputs = defaultInputsForProfile(profile);
    const results = calculateOwnership(inputs);
    expect(results.dryVariableHourlyCost).toBeLessThan(results.wetVariableHourlyCost);
  });

  it('wet hourly cost is less than fully allocated hourly cost', () => {
    const profile = getProfile('g700');
    const inputs = defaultInputsForProfile(profile);
    const results = calculateOwnership(inputs);
    expect(results.wetVariableHourlyCost).toBeLessThan(results.fullyAllocatedHourlyCost);
  });
});

// ─── calculateOwnership — depreciation ───────────────────────────────────────

describe('calculateOwnership — depreciation', () => {
  it('annual depreciation is positive for non-zero purchase price', () => {
    const profile = getProfile('g650er');
    const inputs = defaultInputsForProfile(profile);
    const results = calculateOwnership(inputs);
    expect(results.annualDepreciation).toBeGreaterThan(0);
  });

  it('projected resale value is less than purchase price after 5 years', () => {
    const profile = getProfile('global-7500');
    const inputs = defaultInputsForProfile(profile);
    const results = calculateOwnership(inputs);
    expect(results.projectedResaleValue).toBeLessThan(inputs.acquisition.purchasePriceUsd);
  });
});

// ─── calculateOwnership — multi-year projections ─────────────────────────────

describe('calculateOwnership — multi-year projections', () => {
  it('5-year total cost is greater than 1-year cost', () => {
    const profile = getProfile('challenger-3500');
    const inputs = defaultInputsForProfile(profile);
    const results = calculateOwnership(inputs);
    expect(results.fiveYearTotalCost).toBeGreaterThan(results.annualCashOperatingCost);
  });

  it('10-year total cost is greater than 5-year total cost', () => {
    const profile = getProfile('challenger-3500');
    const inputs = defaultInputsForProfile(profile);
    const results = calculateOwnership(inputs);
    expect(results.tenYearTotalCost).toBeGreaterThan(results.fiveYearTotalCost);
  });

  it('yearlyProjection has entries for each year', () => {
    const profile = getProfile('g500');
    const inputs = defaultInputsForProfile(profile);
    const results = calculateOwnership(inputs);
    expect(results.yearlyProjection.length).toBeGreaterThan(0);
  });
});

// ─── calculateOwnership — charter offset ─────────────────────────────────────

describe('calculateOwnership — charter offset', () => {
  it('charter revenue reduces net cost when enabled', () => {
    const profile = getProfile('challenger-3500');
    const inputsWithCharter = defaultInputsForProfile(profile);
    inputsWithCharter.charterOffset.charterHoursPerYear = 100;

    const rWith = calculateOwnership(inputsWithCharter);

    expect(rWith.charterRevenue).toBeGreaterThan(0);
    expect(rWith.netCharterOffset).toBeGreaterThan(0);
  });
});

// ─── fmtUsd / fmtPct ─────────────────────────────────────────────────────────

describe('fmtUsd', () => {
  it('formats a positive number as USD', () => {
    const result = fmtUsd(1_500_000);
    expect(result).toContain('1');
    expect(result).toContain('500');
  });

  it('formats zero', () => {
    const result = fmtUsd(0);
    expect(typeof result).toBe('string');
  });
});

describe('fmtPct', () => {
  it('formats a percentage', () => {
    const result = fmtPct(6.5);
    expect(result).toContain('6');
  });
});

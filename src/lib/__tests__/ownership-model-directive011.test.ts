/**
 * DIRECTIVE 011 PHASE 1 ACCEPTANCE TESTS — ownership-model.ts
 *
 * ERRORS TARGETED:
 *
 * D011-1: Math.max(0, ...) clamp on netCharterOffset.
 *         Charter losses must be reflected as additional ownership expenses.
 *         Old: netCharterOffset = Math.max(0, charterNetRevenue - charterIncrementalCosts)
 *         New: netCharterOffset = charterNetRevenue - charterIncrementalCosts (may be negative)
 *
 * D011-2: Charter offset omitted repositioning hours.
 *         Repositioning flights generate costs but no revenue.
 *
 * D011-3: Charter offset omitted incremental annual fixed costs.
 *         Commercial insurance premium, listing fees, compliance costs.
 *
 * D011-4: annualFlightHours definition ambiguity.
 *         annualFlightHours = personal hours only. Charter hours tracked separately.
 *
 * D011-5: Depreciation slowdown factor not disclosed.
 *         Years 6–10 use 70% of the years 1–5 rate. Must be disclosed in results.
 *
 * D011-6: Zero-hour fully allocated cost must display as N/A (0 in engine, N/A in UI).
 *
 * HAND-CALCULATED EXPECTED VALUES
 * ────────────────────────────────
 * FIXTURE A — Charter loss scenario:
 *   100 charter hours at $2,000/hr (low rate), 20% operator rev-share
 *   Fuel: 200 GPH × $5/gal = $1,000/hr
 *   Engine: $300/hr, APU: $40/hr, Airframe: $80/hr
 *   Landing: $50/hr, Handling: $50/hr, Catering: $30/hr
 *   Per-hour incremental = $1,000 + $300 + $40 + $80 + $50 + $50 + $30 = $1,550/hr
 *   Repositioning: 20% × 100 = 20 hrs at $1,420/hr (fuel + reserves, no landing/handling/catering)
 *   Incremental fixed: $50,000
 *
 *   grossRevenue = 100 × 2,000 = 200,000
 *   operatorShare = 200,000 × 0.20 = 40,000
 *   charterNetRevenue = 160,000
 *   charterIncrementalHourlyCosts = 100 × 1,550 + 20 × 1,420 = 155,000 + 28,400 = 183,400
 *   charterIncrementalFixedCosts = 50,000
 *   charterIncrementalCosts = 183,400 + 50,000 = 233,400
 *   netCharterOffset = 160,000 − 233,400 = −73,400  ← LOSS
 *
 * FIXTURE B — Charter profit scenario:
 *   100 charter hours at $6,000/hr, 20% operator rev-share
 *   Same per-hour costs as Fixture A
 *   grossRevenue = 600,000
 *   operatorShare = 120,000
 *   charterNetRevenue = 480,000
 *   charterIncrementalHourlyCosts = 183,400 (same)
 *   charterIncrementalFixedCosts = 50,000
 *   netCharterOffset = 480,000 − 233,400 = 246,600  ← PROFIT
 *
 * FIXTURE C — Repositioning hours:
 *   50 charter hours, 40% repositioning = 20 repositioning hours
 *   Repositioning costs = 20 × (fuel + engine + APU + airframe) = 20 × 1,420 = 28,400
 *   (No landing/handling/catering on repositioning)
 *
 * FIXTURE D — Depreciation disclosure:
 *   5% rate years 1–5 → 3.5% years 6–10 (70% of 5%)
 *   Year 6 aircraft value must use 3.5%, not 5%
 */

import { describe, it, expect } from 'vitest';
import { calculateOwnership } from '../ownership-model';
import type { OwnershipInputs, AircraftProfile } from '../ownership-model';

const BASE_PROFILE: AircraftProfile = {
  id: 'directive-011-test',
  name: 'Directive 011 Test Aircraft',
  category: 'midsize-jet',
  newListPriceUsd: 12_000_000,
  preOwnedPriceUsd: 10_000_000,
  fuelBurnGph: 200,
  engineReservePerHour: 300,
  apuReservePerHour: 40,
  airframeReservePerHour: 80,
  scheduledInspectionPerYear: 0,
  hullInsuranceRatePct: 0,
  liabilityInsuranceUsd: 0,
  minCrew: 2,
  recommendedCrew: 2,
  flightAttendantTypical: false,
  hangarSqFt: 5_000,
  depreciationRatePct: 5.0,
  managementFeeUsd: 0,
  connectivityPerYear: 0,
};

function buildInputs(opts: {
  purchasePrice?: number;
  financingPct?: number;
  annualFlightHours?: number;
  depreciationRatePct?: number;
  charterHoursPerYear?: number;
  charterRatePerHour?: number;
  charterManagementFeePct?: number;
  repositioningHoursPct?: number;
  incrementalAnnualFixedCosts?: number;
  fuelBurnGph?: number;
  fuelPricePerGallon?: number;
  engineReservePerHour?: number;
  apuReservePerHour?: number;
  airframeReservePerHour?: number;
  landingFeesPerHour?: number;
  handlingFeesPerHour?: number;
  cateringPerHour?: number;
}): OwnershipInputs {
  const price = opts.purchasePrice ?? 10_000_000;
  return {
    aircraft: {
      ...BASE_PROFILE,
      preOwnedPriceUsd: price,
      depreciationRatePct: opts.depreciationRatePct ?? 5.0,
      fuelBurnGph: opts.fuelBurnGph ?? 200,
      engineReservePerHour: opts.engineReservePerHour ?? 300,
      apuReservePerHour: opts.apuReservePerHour ?? 40,
      airframeReservePerHour: opts.airframeReservePerHour ?? 80,
    },
    acquisition: {
      purchasePriceUsd: price,
      acquisitionCommissionPct: 0,
      escrowFeesUsd: 0,
      prePurchaseInspectionUsd: 0,
      legalFeesUsd: 0,
      registrationCostsUsd: 0,
      salesTaxPct: 0,
      financingPct: opts.financingPct ?? 0,
      interestRatePct: 6,
      loanTermYears: 10,
      opportunityCostOfCapitalPct: 0,
    },
    crew: {
      captainSalaryUsd: 0,
      firstOfficerSalaryUsd: 0,
      additionalPilots: 0,
      additionalPilotSalaryUsd: 0,
      flightAttendants: 0,
      flightAttendantSalaryUsd: 0,
      contractCrewCostPerYear: 0,
      payrollTaxRatePct: 0,
      benefitsRatePct: 0,
      recurrentTrainingPerCrewUsd: 0,
      travelAccommodationPerYear: 0,
    },
    insurance: {
      hullInsuranceRatePct: 0,
      liabilityInsuranceUsd: 0,
      charterCoverageUsd: 0,
      internationalCoverageUsd: 0,
      otherInsuranceUsd: 0,
    },
    hangar: {
      monthlyHangarCostUsd: 0,
      airportFeePerYear: 0,
      groundHandlingPerYear: 0,
    },
    operating: {
      annualFlightHours: opts.annualFlightHours ?? 300,
      fuelBurnGph: opts.fuelBurnGph ?? 200,
      jetAFuelPricePerGallon: opts.fuelPricePerGallon ?? 5.0,
      engineReservePerHour: opts.engineReservePerHour ?? 300,
      apuReservePerHour: opts.apuReservePerHour ?? 40,
      airframeReservePerHour: opts.airframeReservePerHour ?? 80,
      scheduledInspectionPerYear: 0,
      unscheduledMaintenanceReservePerYear: 0,
      landingFeesPerHour: opts.landingFeesPerHour ?? 50,
      handlingFeesPerHour: opts.handlingFeesPerHour ?? 50,
      cateringPerHour: opts.cateringPerHour ?? 30,
      cleaningPerYear: 0,
      deicingPerYear: 0,
      connectivityPerYear: 0,
      managementFeeUsd: 0,
    },
    depreciation: {
      depreciationRatePct: opts.depreciationRatePct ?? 5.0,
      projectedResaleYears: 5,
    },
    charterOffset: {
      charterHoursPerYear: opts.charterHoursPerYear ?? 0,
      charterRatePerHour: opts.charterRatePerHour ?? 0,
      charterManagementFeePct: opts.charterManagementFeePct ?? 20,
      repositioningHoursPct: opts.repositioningHoursPct ?? 0,
      incrementalAnnualFixedCosts: opts.incrementalAnnualFixedCosts ?? 0,
    },
  };
}

// ─── D011-1: Charter loss reflected (no Math.max clamp) ──────────────────────

describe('D011-1 — Charter loss: negative netCharterOffset reflected accurately', () => {
  // Fixture A: low charter rate ($2,000/hr) with high incremental costs → net loss
  const inputs = buildInputs({
    charterHoursPerYear: 100,
    charterRatePerHour: 2_000,
    charterManagementFeePct: 20,
    repositioningHoursPct: 20,
    incrementalAnnualFixedCosts: 50_000,
    fuelBurnGph: 200,
    fuelPricePerGallon: 5.0,
    engineReservePerHour: 300,
    apuReservePerHour: 40,
    airframeReservePerHour: 80,
    landingFeesPerHour: 50,
    handlingFeesPerHour: 50,
    cateringPerHour: 30,
  });
  const r = calculateOwnership(inputs);

  it('charterRevenue = $200,000 (100 hrs × $2,000)', () => {
    expect(r.charterRevenue).toBeCloseTo(200_000, 0);
  });

  it('charterOperatorShare = $40,000 (20% of $200,000)', () => {
    expect(r.charterOperatorShare).toBeCloseTo(40_000, 0);
  });

  it('charterNetRevenue = $160,000', () => {
    expect(r.charterNetRevenue).toBeCloseTo(160_000, 0);
  });

  it('charterRepositioningHours = 20 (20% of 100 billable hours)', () => {
    expect(r.charterRepositioningHours).toBeCloseTo(20, 0);
  });

  it('charterIncrementalHourlyCosts = $183,400 (100 × $1,550 + 20 × $1,420)', () => {
    // Billable: 100 × (1000 + 300 + 40 + 80 + 50 + 50 + 30) = 100 × 1,550 = 155,000
    // Repositioning: 20 × (1000 + 300 + 40 + 80) = 20 × 1,420 = 28,400
    // Total: 183,400
    expect(r.charterIncrementalHourlyCosts).toBeCloseTo(183_400, 0);
  });

  it('charterIncrementalFixedCosts = $50,000', () => {
    expect(r.charterIncrementalFixedCosts).toBeCloseTo(50_000, 0);
  });

  it('charterIncrementalCosts = $233,400 (hourly + fixed)', () => {
    expect(r.charterIncrementalCosts).toBeCloseTo(233_400, 0);
  });

  it('netCharterOffset = −$73,400 (charter generates a loss)', () => {
    // 160,000 − 233,400 = −73,400
    expect(r.netCharterOffset).toBeCloseTo(-73_400, 0);
  });

  it('netCharterOffset IS NEGATIVE (not clamped to zero)', () => {
    expect(r.netCharterOffset).toBeLessThan(0);
  });

  it('OLD FORMULA Math.max(0, ...) would have returned 0 — new formula returns −73,400', () => {
    const oldFormula = Math.max(0, r.netCharterOffset);
    expect(oldFormula).toBe(0);
    expect(r.netCharterOffset).not.toBe(0);
    expect(r.netCharterOffset).toBeCloseTo(-73_400, 0);
  });

  it('cumulativeNetCost increases faster than cumulativeCost when charter generates a loss', () => {
    // When netCharterOffset < 0, subtracting it from cumulative cost ADDS to it
    // cumulativeNetCost = cumulativeCost - netCharterOffset = cumulativeCost + |loss|
    expect(r.yearlyProjection[4].cumulativeNetCost).toBeGreaterThan(r.yearlyProjection[4].cumulativeCost);
  });
});

// ─── D011-1b: Charter profit scenario ────────────────────────────────────────

describe('D011-1b — Charter profit: positive netCharterOffset', () => {
  // Fixture B: high charter rate ($6,000/hr) → net profit
  const inputs = buildInputs({
    charterHoursPerYear: 100,
    charterRatePerHour: 6_000,
    charterManagementFeePct: 20,
    repositioningHoursPct: 20,
    incrementalAnnualFixedCosts: 50_000,
    fuelBurnGph: 200,
    fuelPricePerGallon: 5.0,
    engineReservePerHour: 300,
    apuReservePerHour: 40,
    airframeReservePerHour: 80,
    landingFeesPerHour: 50,
    handlingFeesPerHour: 50,
    cateringPerHour: 30,
  });
  const r = calculateOwnership(inputs);

  it('charterRevenue = $600,000', () => {
    expect(r.charterRevenue).toBeCloseTo(600_000, 0);
  });

  it('netCharterOffset = $246,600 (profit)', () => {
    // charterNetRevenue = 480,000; charterIncrementalCosts = 233,400
    // netCharterOffset = 480,000 − 233,400 = 246,600
    expect(r.netCharterOffset).toBeCloseTo(246_600, 0);
  });

  it('netCharterOffset IS POSITIVE', () => {
    expect(r.netCharterOffset).toBeGreaterThan(0);
  });

  it('cumulativeNetCost is less than cumulativeCost (charter reduces ownership cost)', () => {
    expect(r.yearlyProjection[4].cumulativeNetCost).toBeLessThan(r.yearlyProjection[4].cumulativeCost);
  });
});

// ─── D011-2: Repositioning hours ─────────────────────────────────────────────

describe('D011-2 — Repositioning hours: costs without revenue', () => {
  it('repositioning hours = charterHoursPerYear × repositioningHoursPct / 100', () => {
    const inputs = buildInputs({ charterHoursPerYear: 50, repositioningHoursPct: 40 });
    const r = calculateOwnership(inputs);
    expect(r.charterRepositioningHours).toBeCloseTo(20, 0);
  });

  it('repositioning hours = 0 when repositioningHoursPct = 0', () => {
    const inputs = buildInputs({ charterHoursPerYear: 100, repositioningHoursPct: 0 });
    const r = calculateOwnership(inputs);
    expect(r.charterRepositioningHours).toBe(0);
  });

  it('repositioning costs are included in charterIncrementalHourlyCosts', () => {
    const withRepo = buildInputs({
      charterHoursPerYear: 100, repositioningHoursPct: 20,
      fuelBurnGph: 200, fuelPricePerGallon: 5.0,
      engineReservePerHour: 300, apuReservePerHour: 40, airframeReservePerHour: 80,
      landingFeesPerHour: 0, handlingFeesPerHour: 0, cateringPerHour: 0,
    });
    const withoutRepo = buildInputs({
      charterHoursPerYear: 100, repositioningHoursPct: 0,
      fuelBurnGph: 200, fuelPricePerGallon: 5.0,
      engineReservePerHour: 300, apuReservePerHour: 40, airframeReservePerHour: 80,
      landingFeesPerHour: 0, handlingFeesPerHour: 0, cateringPerHour: 0,
    });
    const rWith = calculateOwnership(withRepo);
    const rWithout = calculateOwnership(withoutRepo);
    // With 20% repositioning: 20 extra hours at $1,420/hr = $28,400 more
    expect(rWith.charterIncrementalHourlyCosts).toBeGreaterThan(rWithout.charterIncrementalHourlyCosts);
    expect(rWith.charterIncrementalHourlyCosts - rWithout.charterIncrementalHourlyCosts).toBeCloseTo(28_400, 0);
  });

  it('repositioning does NOT include landing/handling/catering (ferry flights)', () => {
    // With landing $100/hr, handling $100/hr, catering $100/hr on billable hours only
    // Repositioning should not include those
    const inputs = buildInputs({
      charterHoursPerYear: 100, repositioningHoursPct: 20,
      fuelBurnGph: 0, fuelPricePerGallon: 5.0,
      engineReservePerHour: 0, apuReservePerHour: 0, airframeReservePerHour: 0,
      landingFeesPerHour: 100, handlingFeesPerHour: 100, cateringPerHour: 100,
    });
    const r = calculateOwnership(inputs);
    // Billable: 100 × (100+100+100) = 30,000
    // Repositioning: 20 × 0 (no landing/handling/catering on ferry) = 0
    expect(r.charterIncrementalHourlyCosts).toBeCloseTo(30_000, 0);
  });
});

// ─── D011-3: Incremental annual fixed costs ───────────────────────────────────

describe('D011-3 — Incremental annual fixed costs', () => {
  it('charterIncrementalFixedCosts = incrementalAnnualFixedCosts input', () => {
    const inputs = buildInputs({ charterHoursPerYear: 100, incrementalAnnualFixedCosts: 75_000 });
    const r = calculateOwnership(inputs);
    expect(r.charterIncrementalFixedCosts).toBeCloseTo(75_000, 0);
  });

  it('charterIncrementalFixedCosts = 0 when not specified', () => {
    const inputs = buildInputs({ charterHoursPerYear: 100, incrementalAnnualFixedCosts: 0 });
    const r = calculateOwnership(inputs);
    expect(r.charterIncrementalFixedCosts).toBe(0);
  });

  it('incremental fixed costs reduce netCharterOffset', () => {
    const withFixed = buildInputs({ charterHoursPerYear: 100, charterRatePerHour: 6_000, incrementalAnnualFixedCosts: 100_000 });
    const withoutFixed = buildInputs({ charterHoursPerYear: 100, charterRatePerHour: 6_000, incrementalAnnualFixedCosts: 0 });
    const rWith = calculateOwnership(withFixed);
    const rWithout = calculateOwnership(withoutFixed);
    expect(rWithout.netCharterOffset - rWith.netCharterOffset).toBeCloseTo(100_000, 0);
  });

  it('incremental fixed costs can push profitable charter into a loss', () => {
    // Marginal charter: just barely profitable without fixed costs
    const withFixed = buildInputs({
      charterHoursPerYear: 10, charterRatePerHour: 6_000, charterManagementFeePct: 20,
      repositioningHoursPct: 0, incrementalAnnualFixedCosts: 1_000_000,
      fuelBurnGph: 0, engineReservePerHour: 0, apuReservePerHour: 0, airframeReservePerHour: 0,
      landingFeesPerHour: 0, handlingFeesPerHour: 0, cateringPerHour: 0,
    });
    const r = calculateOwnership(withFixed);
    // grossRevenue = 60,000; operatorShare = 12,000; netRevenue = 48,000
    // incrementalFixed = 1,000,000 → net = 48,000 − 1,000,000 = −952,000
    expect(r.netCharterOffset).toBeLessThan(0);
  });
});

// ─── D011-4: annualFlightHours = personal hours only ─────────────────────────

describe('D011-4 — annualFlightHours = personal hours only', () => {
  it('annualCashOperatingCost uses personal hours (not charter hours) for variable costs', () => {
    // 100 personal hours, 200 charter hours
    // annualCashOperatingCost should be based on 100 personal hours
    const inputs100 = buildInputs({ annualFlightHours: 100, charterHoursPerYear: 200 });
    const inputs200 = buildInputs({ annualFlightHours: 200, charterHoursPerYear: 100 });
    const r100 = calculateOwnership(inputs100);
    const r200 = calculateOwnership(inputs200);
    // annualCashOperatingCost differs because personal hours differ
    expect(r100.annualCashOperatingCost).not.toBeCloseTo(r200.annualCashOperatingCost, 0);
  });

  it('fullyAllocatedHourlyCost uses personal hours only', () => {
    // 200 personal hours, 100 charter hours
    // fullyAllocatedHourlyCost = annualCashOperatingCost / 200 (personal only)
    const inputs = buildInputs({
      annualFlightHours: 200,
      charterHoursPerYear: 100,
      fuelBurnGph: 0, engineReservePerHour: 0, apuReservePerHour: 0, airframeReservePerHour: 0,
      landingFeesPerHour: 0, handlingFeesPerHour: 0, cateringPerHour: 0,
    });
    const r = calculateOwnership(inputs);
    // annualCashOperatingCost = 0 (no costs set), so fullyAllocatedHourlyCost = 0
    expect(r.fullyAllocatedHourlyCost).toBe(0);
  });

  it('charter hours do not inflate annualCashOperatingCost (no double-count)', () => {
    // Charter incremental costs are tracked separately in charterIncrementalCosts
    // annualCashOperatingCost should be the same regardless of charter hours
    const noCharter = buildInputs({ annualFlightHours: 300, charterHoursPerYear: 0 });
    const withCharter = buildInputs({ annualFlightHours: 300, charterHoursPerYear: 200 });
    const rNo = calculateOwnership(noCharter);
    const rWith = calculateOwnership(withCharter);
    expect(rNo.annualCashOperatingCost).toBeCloseTo(rWith.annualCashOperatingCost, 0);
  });
});

// ─── D011-5: Depreciation slowdown disclosure ────────────────────────────────

describe('D011-5 — Depreciation slowdown factor disclosed in results', () => {
  const inputs = buildInputs({ depreciationRatePct: 5.0 });
  const r = calculateOwnership(inputs);

  it('depreciationSlowdownFactor = 0.70', () => {
    expect(r.depreciationSlowdownFactor).toBeCloseTo(0.70, 2);
  });

  it('depreciationRatePct = 5.0 (years 1–5)', () => {
    expect(r.depreciationRatePct).toBeCloseTo(5.0, 1);
  });

  it('depreciationRatePctYears6to10 = 3.5 (70% of 5%)', () => {
    expect(r.depreciationRatePctYears6to10).toBeCloseTo(3.5, 1);
  });

  it('year-6 aircraft value uses 3.5% rate, not 5%', () => {
    // Year 5 value: 10,000,000 × 0.95^5 = 7,737,809.375
    // Year 6 with 5%: 7,737,809.375 × 0.95 = 7,350,918.9
    // Year 6 with 3.5%: 7,737,809.375 × 0.965 = 7,466,985.5
    const year5Value = r.yearlyProjection[4].aircraftValue;
    const year6Value = r.yearlyProjection[5].aircraftValue;
    const expectedWith35 = year5Value * (1 - 0.035);
    const expectedWith50 = year5Value * (1 - 0.05);
    expect(year6Value).toBeCloseTo(expectedWith35, 0);
    expect(year6Value).not.toBeCloseTo(expectedWith50, 0);
  });

  it('year-10 aircraft value is higher than if 5% rate continued (slower depreciation)', () => {
    // If 5% continued: 10M × 0.95^10 = 5,987,369
    // With slowdown: higher (less depreciation in years 6–10)
    const year10Value = r.yearlyProjection[9].aircraftValue;
    const year10If5pctContinued = 10_000_000 * Math.pow(0.95, 10);
    expect(year10Value).toBeGreaterThan(year10If5pctContinued);
  });
});

// ─── D011-6: Zero-hour display ────────────────────────────────────────────────

describe('D011-6 — Zero-hour fully allocated cost = 0 in engine (N/A in UI)', () => {
  const inputs = buildInputs({ annualFlightHours: 0 });
  const r = calculateOwnership(inputs);

  it('fullyAllocatedHourlyCost = 0 when annualFlightHours = 0', () => {
    expect(r.fullyAllocatedHourlyCost).toBe(0);
  });

  it('fullyAllocatedHourlyCost is not NaN', () => {
    expect(Number.isNaN(r.fullyAllocatedHourlyCost)).toBe(false);
  });

  it('fullyAllocatedHourlyCost is not Infinity', () => {
    expect(Number.isFinite(r.fullyAllocatedHourlyCost)).toBe(true);
  });
});

// ─── D011-7: Comprehensive — charter loss increases 5-year net cost ───────────

describe('D011-7 — Charter loss increases net ownership cost', () => {
  const noCharter = buildInputs({ charterHoursPerYear: 0 });
  const charterLoss = buildInputs({
    charterHoursPerYear: 100,
    charterRatePerHour: 2_000, // low rate → loss
    charterManagementFeePct: 20,
    repositioningHoursPct: 20,
    incrementalAnnualFixedCosts: 50_000,
    fuelBurnGph: 200, fuelPricePerGallon: 5.0,
    engineReservePerHour: 300, apuReservePerHour: 40, airframeReservePerHour: 80,
    landingFeesPerHour: 50, handlingFeesPerHour: 50, cateringPerHour: 30,
  });
  const charterProfit = buildInputs({
    charterHoursPerYear: 100,
    charterRatePerHour: 6_000, // high rate → profit
    charterManagementFeePct: 20,
    repositioningHoursPct: 20,
    incrementalAnnualFixedCosts: 50_000,
    fuelBurnGph: 200, fuelPricePerGallon: 5.0,
    engineReservePerHour: 300, apuReservePerHour: 40, airframeReservePerHour: 80,
    landingFeesPerHour: 50, handlingFeesPerHour: 50, cateringPerHour: 30,
  });

  const rNo = calculateOwnership(noCharter);
  const rLoss = calculateOwnership(charterLoss);
  const rProfit = calculateOwnership(charterProfit);

  it('charter loss increases 5-year cumulative net cost vs no charter', () => {
    expect(rLoss.yearlyProjection[4].cumulativeNetCost).toBeGreaterThan(rNo.yearlyProjection[4].cumulativeCost);
  });

  it('charter profit reduces 5-year cumulative net cost vs no charter', () => {
    expect(rProfit.yearlyProjection[4].cumulativeNetCost).toBeLessThan(rNo.yearlyProjection[4].cumulativeCost);
  });

  it('charter loss scenario has higher cumulative net cost than charter profit scenario', () => {
    expect(rLoss.yearlyProjection[4].cumulativeNetCost).toBeGreaterThan(rProfit.yearlyProjection[4].cumulativeNetCost);
  });

  it('all result values are finite (no NaN or Infinity) in loss scenario', () => {
    const checks = [
      rLoss.charterRevenue, rLoss.charterOperatorShare, rLoss.charterNetRevenue,
      rLoss.charterIncrementalHourlyCosts, rLoss.charterRepositioningHours,
      rLoss.charterIncrementalFixedCosts, rLoss.charterIncrementalCosts,
      rLoss.netCharterOffset, rLoss.fiveYearNetCost, rLoss.tenYearNetCost,
    ];
    for (const v of checks) {
      expect(Number.isFinite(v)).toBe(true);
      expect(Number.isNaN(v)).toBe(false);
    }
  });
});

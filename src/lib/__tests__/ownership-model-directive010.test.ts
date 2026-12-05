/**
 * DIRECTIVE 010 ACCEPTANCE TESTS — ownership-model.ts
 *
 * These tests are written to EXPOSE the specific errors identified in CTO Directive 010.
 * Each test is derived from first principles, not from running the model and recording output.
 *
 * ERRORS TARGETED:
 *
 * D010-1: Net ownership cost omitted initial acquisition cash outlay (downPayment) and
 *         outstanding loan balance at resale. Old formula: fiveYearNetCost = fiveYearTotalCost − resaleValue.
 *         Correct formula: downPayment + cumulative(operating + debt service) + outstanding loan balance − resale.
 *
 * D010-2: fullyAllocatedHourlyCost double-counted costs. Old formula:
 *         (annualFixedCosts + operatingResult.totalOperatingCost) / hrs
 *         annualFixedCosts already included scheduled inspections, cleaning, deicing, connectivity,
 *         management fee — all of which are also in operatingResult.totalOperatingCost.
 *         Correct formula: annualCashOperatingCost / hrs (no double-count).
 *
 * D010-3: Zero-hour NaN/Infinity. Old formula divided by hrs=0.
 *         Correct: fullyAllocatedHourlyCost = 0 when hrs = 0.
 *
 * D010-4: Charter offset used only management fee deduction (grossRevenue × (1 − mgmtPct)).
 *         Correct: deduct all incremental costs (fuel, engine/APU/airframe reserves per charter hour).
 *
 * D010-5: variableHourlyCostDry divided annual totals by hrs, producing NaN at zero hours.
 *         Correct: compute directly from per-hour rate assumptions.
 *
 * HAND-CALCULATED EXPECTED VALUES
 * ────────────────────────────────
 * FIXTURE A: $10M unfinanced, $1M/yr operating costs, 5% depreciation, no other costs.
 *   downPayment = $10,000,000 (100% cash)
 *   annualDebtService = 0
 *   Year-by-year aircraft values (compound 5% depreciation):
 *     Y1: 10,000,000 × 0.95 = 9,500,000
 *     Y2: 9,500,000 × 0.95 = 9,025,000
 *     Y3: 9,025,000 × 0.95 = 8,573,750
 *     Y4: 8,573,750 × 0.95 = 8,145,062.50
 *     Y5: 8,145,062.50 × 0.95 = 7,737,809.375
 *   fiveYearResaleValue = 7,737,809.375
 *   fiveYearTotalCost (operating only, no debt service) = 5 × 1,000,000 = 5,000,000
 *   fiveYearLoanBalance = 0 (unfinanced)
 *   fiveYearNetCost = 10,000,000 + 5,000,000 + 0 − 7,737,809.375 = 7,262,190.625
 *
 * FIXTURE B: $10M, 50% financed, 6% interest, 10-year term, $1M/yr operating, 5% depreciation.
 *   loanAmount = 5,000,000
 *   downPayment = 5,000,000
 *   mp ≈ 55,510.22/month → annualDebtService ≈ 666,122.64
 *   fiveYearTotalCost = 5 × (1,000,000 + 666,122.64) ≈ 8,330,613.20
 *   fiveYearResaleValue = 7,737,809.375 (same depreciation)
 *   fiveYearLoanBalance: remaining balance after 60 payments on $5M, 6%, 10yr
 *     Using standard formula: mp × (1 − (1+r)^−(n−60)) / r
 *     r = 0.005, n = 120, payments completed = 60
 *     balance = 55,510.22 × (1 − 1.005^−60) / 0.005
 *             = 55,510.22 × (1 − 0.74137) / 0.005
 *             = 55,510.22 × 51.7256 ≈ 2,871,000 (approx)
 *   fiveYearNetCost = 5,000,000 + 8,330,613.20 + 2,871,000 − 7,737,809.375 ≈ 8,463,803.83
 *   (The exact value is computed by the model; the test verifies the formula structure.)
 *
 * FIXTURE C: fullyAllocatedHourlyCost — verify no double-count.
 *   With only management fee ($120,000/yr) and 300 hours, no other costs:
 *   annualCashOperatingCost = 120,000
 *   fullyAllocatedHourlyCost = 120,000 / 300 = 400
 *   Old formula would have been: (annualFixedCosts + totalOperatingCost) / 300
 *   annualFixedCosts includes managementFee = 120,000
 *   totalOperatingCost also includes managementFee = 120,000
 *   Old result: (120,000 + 120,000) / 300 = 800 — WRONG (double-count)
 *   New result: 120,000 / 300 = 400 — CORRECT
 *
 * FIXTURE D: Zero hours — no NaN/Infinity.
 *
 * FIXTURE E: Charter offset — verify incremental costs are deducted.
 *   100 charter hours at $5,000/hr, 20% operator rev-share, 200 GPH fuel at $5/gal,
 *   $300/hr engine reserve, $40/hr APU reserve, $80/hr airframe reserve.
 *   grossRevenue = 100 × 5,000 = 500,000
 *   operatorShare = 500,000 × 0.20 = 100,000
 *   charterNetRevenue = 400,000
 *   charterIncrementalCosts = 100 × (200 × 5 + 300 + 40 + 80) = 100 × 1,420 = 142,000
 *   netCharterOffset = 400,000 − 142,000 = 258,000
 *   Old formula: 500,000 × (1 − 0.20) = 400,000 — WRONG (omits incremental costs)
 */

import { describe, it, expect } from 'vitest';
import { calculateOwnership } from '../ownership-model';
import type { OwnershipInputs, AircraftProfile } from '../ownership-model';

// ─── Minimal profile for numerical tests ─────────────────────────────────────

const BASE_PROFILE: AircraftProfile = {
  id: 'directive-010-test',
  name: 'Directive 010 Test Aircraft',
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

/** Build minimal OwnershipInputs with only the specified costs active. */
function buildInputs(opts: {
  purchasePrice?: number;
  financingPct?: number;
  interestRatePct?: number;
  loanTermYears?: number;
  annualFlightHours?: number;
  depreciationRatePct?: number;
  projectedResaleYears?: number;
  managementFeeUsd?: number;
  charterHoursPerYear?: number;
  charterRatePerHour?: number;
  charterManagementFeePct?: number;
  fuelBurnGph?: number;
  fuelPricePerGallon?: number;
  engineReservePerHour?: number;
  apuReservePerHour?: number;
  airframeReservePerHour?: number;
  /** Annual operating cost shortcut: sets managementFeeUsd to this value (all other operating = 0) */
  annualOperatingCost?: number;
}): OwnershipInputs {
  const price = opts.purchasePrice ?? 10_000_000;
  const mgmtFee = opts.annualOperatingCost ?? opts.managementFeeUsd ?? 0;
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
      interestRatePct: opts.interestRatePct ?? 6,
      loanTermYears: opts.loanTermYears ?? 10,
      opportunityCostOfCapitalPct: 0, // zero to isolate cash cost tests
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
      landingFeesPerHour: 0,
      handlingFeesPerHour: 0,
      cateringPerHour: 0,
      cleaningPerYear: 0,
      deicingPerYear: 0,
      connectivityPerYear: 0,
      managementFeeUsd: mgmtFee,
    },
    depreciation: {
      depreciationRatePct: opts.depreciationRatePct ?? 5.0,
      projectedResaleYears: opts.projectedResaleYears ?? 5,
    },
    charterOffset: {
      charterHoursPerYear: opts.charterHoursPerYear ?? 0,
      charterRatePerHour: opts.charterRatePerHour ?? 0,
      charterManagementFeePct: opts.charterManagementFeePct ?? 0,
      repositioningHoursPct: 0,
      incrementalAnnualFixedCosts: 0,
    },
  };
}

// ─── D010-1: Net cash ownership cost formula ─────────────────────────────────

describe('D010-1 — Net cash ownership cost: unfinanced $10M, $1M/yr operating, 5% depreciation', () => {
  // This is the exact scenario specified in Directive 010.
  // Expected values are hand-calculated (see file header).
  const inputs = buildInputs({
    purchasePrice: 10_000_000,
    financingPct: 0,
    annualOperatingCost: 1_000_000,
    depreciationRatePct: 5.0,
    annualFlightHours: 0, // zero hours so fuel/reserves don't interfere
  });
  const r = calculateOwnership(inputs);

  it('downPayment = $10,000,000 (100% cash purchase)', () => {
    expect(r.acquisition.downPayment).toBeCloseTo(10_000_000, 0);
  });

  it('annualDebtService = 0 (unfinanced)', () => {
    expect(r.annualDebtService).toBe(0);
  });

  it('annualCashOperatingCost = $1,000,000', () => {
    expect(r.annualCashOperatingCost).toBeCloseTo(1_000_000, 0);
  });

  it('fiveYearResaleValue ≈ $7,737,809.38 (compound 5% depreciation over 5 years)', () => {
    // 10,000,000 × 0.95^5 = 10,000,000 × 0.7737809375 = 7,737,809.375
    expect(r.fiveYearResaleValue).toBeCloseTo(7_737_809.375, 0);
  });

  it('fiveYearTotalCost = $5,000,000 (5 years × $1M operating, no debt service)', () => {
    expect(r.fiveYearTotalCost).toBeCloseTo(5_000_000, 0);
  });

  it('fiveYearLoanBalance = 0 (unfinanced)', () => {
    expect(r.fiveYearLoanBalance).toBe(0);
  });

  it('fiveYearNetCost ≈ $7,262,190.63 (Directive 010 specified value)', () => {
    // downPayment + fiveYearTotalCost + fiveYearLoanBalance − fiveYearResaleValue
    // = 10,000,000 + 5,000,000 + 0 − 7,737,809.375 = 7,262,190.625
    expect(r.fiveYearNetCost).toBeCloseTo(7_262_190.625, 0);
  });

  it('fiveYearNetCost = downPayment + fiveYearTotalCost + fiveYearLoanBalance − fiveYearResaleValue', () => {
    const expected = r.acquisition.downPayment + r.fiveYearTotalCost + r.fiveYearLoanBalance - r.fiveYearResaleValue;
    expect(r.fiveYearNetCost).toBeCloseTo(expected, 0);
  });

  it('OLD FORMULA WOULD HAVE BEEN WRONG: fiveYearTotalCost − fiveYearResaleValue ≠ fiveYearNetCost', () => {
    // Old formula: fiveYearNetCost = fiveYearTotalCost − fiveYearResaleValue
    // = 5,000,000 − 7,737,809 = −2,737,809 (negative! — clearly wrong)
    const oldFormula = r.fiveYearTotalCost - r.fiveYearResaleValue;
    expect(r.fiveYearNetCost).not.toBeCloseTo(oldFormula, -3);
    // Old formula gives a negative number (resale > cumulative operating costs)
    expect(oldFormula).toBeLessThan(0);
    // Correct formula gives a positive number (owner is out of pocket)
    expect(r.fiveYearNetCost).toBeGreaterThan(0);
  });
});

// ─── D010-1b: Net cash ownership cost — financed purchase with loan balance ──

describe('D010-1b — Net cash ownership cost: financed $10M, 50%, 6%, 10yr, $1M/yr operating', () => {
  const inputs = buildInputs({
    purchasePrice: 10_000_000,
    financingPct: 50,
    interestRatePct: 6,
    loanTermYears: 10,
    annualOperatingCost: 1_000_000,
    depreciationRatePct: 5.0,
    annualFlightHours: 0,
  });
  const r = calculateOwnership(inputs);

  it('downPayment = $5,000,000', () => {
    expect(r.acquisition.downPayment).toBeCloseTo(5_000_000, 0);
  });

  it('loanAmount = $5,000,000', () => {
    expect(r.acquisition.loanAmount).toBeCloseTo(5_000_000, 0);
  });

  it('fiveYearLoanBalance > 0 (loan not fully paid after 5 years of a 10-year term)', () => {
    expect(r.fiveYearLoanBalance).toBeGreaterThan(0);
  });

  it('fiveYearLoanBalance < loanAmount (some principal has been repaid)', () => {
    expect(r.fiveYearLoanBalance).toBeLessThan(r.acquisition.loanAmount);
  });

  it('fiveYearLoanBalance ≈ half the original loan (rough midpoint of a 10-year amortisation)', () => {
    // After 5 years of a 10-year loan, roughly 40-50% of principal remains
    // (amortisation is front-loaded with interest, so balance > 50% of original)
    expect(r.fiveYearLoanBalance).toBeGreaterThan(r.acquisition.loanAmount * 0.35);
    expect(r.fiveYearLoanBalance).toBeLessThan(r.acquisition.loanAmount * 0.65);
  });

  it('fiveYearNetCost = downPayment + fiveYearTotalCost + fiveYearLoanBalance − fiveYearResaleValue', () => {
    const expected = r.acquisition.downPayment + r.fiveYearTotalCost + r.fiveYearLoanBalance - r.fiveYearResaleValue;
    expect(r.fiveYearNetCost).toBeCloseTo(expected, 0);
  });

  it('fiveYearNetCost > unfinanced equivalent (financing adds interest cost)', () => {
    const unfinancedInputs = buildInputs({
      purchasePrice: 10_000_000,
      financingPct: 0,
      annualOperatingCost: 1_000_000,
      depreciationRatePct: 5.0,
      annualFlightHours: 0,
    });
    const unfinanced = calculateOwnership(unfinancedInputs);
    // Financed net cost should be higher due to interest payments
    expect(r.fiveYearNetCost).toBeGreaterThan(unfinanced.fiveYearNetCost);
  });

  it('tenYearLoanBalance = 0 (loan fully paid after 10 years)', () => {
    expect(r.tenYearLoanBalance).toBeCloseTo(0, -2);
  });

  it('tenYearNetCost = downPayment + tenYearTotalCost + 0 − year10ResaleValue', () => {
    const year10Value = r.yearlyProjection[9].aircraftValue;
    const expected = r.acquisition.downPayment + r.tenYearTotalCost + 0 - year10Value;
    expect(r.tenYearNetCost).toBeCloseTo(expected, 0);
  });
});

// ─── D010-2: fullyAllocatedHourlyCost — no double-count ──────────────────────

describe('D010-2 — fullyAllocatedHourlyCost: no double-counting of fixed costs', () => {
  // Only management fee active ($120,000/yr), 300 hours.
  // annualCashOperatingCost = 120,000
  // fullyAllocatedHourlyCost = 120,000 / 300 = 400
  // OLD (wrong): (annualFixedCosts + totalOperatingCost) / 300
  //   annualFixedCosts includes managementFee = 120,000
  //   totalOperatingCost also includes managementFee = 120,000
  //   Old result: (120,000 + 120,000) / 300 = 800 — double-counted
  const inputs = buildInputs({
    managementFeeUsd: 120_000,
    annualFlightHours: 300,
    financingPct: 0,
    fuelBurnGph: 0,
    engineReservePerHour: 0,
    apuReservePerHour: 0,
    airframeReservePerHour: 0,
  });
  const r = calculateOwnership(inputs);

  it('annualCashOperatingCost = $120,000 (management fee only)', () => {
    expect(r.annualCashOperatingCost).toBeCloseTo(120_000, 0);
  });

  it('fullyAllocatedHourlyCost = $400 (120,000 / 300)', () => {
    expect(r.fullyAllocatedHourlyCost).toBeCloseTo(400, 0);
  });

  it('fullyAllocatedHourlyCost ≠ $800 (old double-count formula would give 800)', () => {
    expect(r.fullyAllocatedHourlyCost).not.toBeCloseTo(800, 0);
  });

  it('fullyAllocatedHourlyCost = annualCashOperatingCost / annualFlightHours', () => {
    const expected = r.annualCashOperatingCost / 300;
    expect(r.fullyAllocatedHourlyCost).toBeCloseTo(expected, 0);
  });
});

describe('D010-2b — fullyAllocatedHourlyCost: with variable costs at 300 hours', () => {
  // Management fee $120,000 + fuel 200 GPH × $5 × 300 hrs = $300,000 + reserves
  // Engine $300/hr × 300 = $90,000; APU $40/hr × 300 = $12,000; Airframe $80/hr × 300 = $24,000
  // annualCashOperatingCost = 120,000 + 300,000 + 90,000 + 12,000 + 24,000 = 546,000
  // fullyAllocatedHourlyCost = 546,000 / 300 = 1,820
  const inputs = buildInputs({
    managementFeeUsd: 120_000,
    annualFlightHours: 300,
    financingPct: 0,
    fuelBurnGph: 200,
    fuelPricePerGallon: 5.0,
    engineReservePerHour: 300,
    apuReservePerHour: 40,
    airframeReservePerHour: 80,
  });
  const r = calculateOwnership(inputs);

  it('annualCashOperatingCost ≈ $546,000', () => {
    expect(r.annualCashOperatingCost).toBeCloseTo(546_000, 0);
  });

  it('fullyAllocatedHourlyCost ≈ $1,820 (546,000 / 300)', () => {
    expect(r.fullyAllocatedHourlyCost).toBeCloseTo(1_820, 0);
  });

  it('fullyAllocatedHourlyCost = annualCashOperatingCost / 300', () => {
    expect(r.fullyAllocatedHourlyCost).toBeCloseTo(r.annualCashOperatingCost / 300, 0);
  });
});

// ─── D010-3: Zero hours — no NaN/Infinity ────────────────────────────────────

describe('D010-3 — Zero annual flight hours: no NaN or Infinity', () => {
  const inputs = buildInputs({ annualFlightHours: 0, managementFeeUsd: 120_000 });
  const r = calculateOwnership(inputs);

  it('fullyAllocatedHourlyCost = 0 (not NaN or Infinity)', () => {
    expect(r.fullyAllocatedHourlyCost).toBe(0);
    expect(Number.isNaN(r.fullyAllocatedHourlyCost)).toBe(false);
    expect(Number.isFinite(r.fullyAllocatedHourlyCost)).toBe(true);
  });

  it('dryVariableHourlyCost is finite (computed from per-hour rates, not annual/hrs)', () => {
    expect(Number.isFinite(r.dryVariableHourlyCost)).toBe(true);
    expect(Number.isNaN(r.dryVariableHourlyCost)).toBe(false);
  });

  it('wetVariableHourlyCost is finite', () => {
    expect(Number.isFinite(r.wetVariableHourlyCost)).toBe(true);
    expect(Number.isNaN(r.wetVariableHourlyCost)).toBe(false);
  });

  it('dryVariableHourlyCost > 0 (per-hour rates are non-zero)', () => {
    // engine $300 + APU $40 + airframe $80 = $420/hr
    expect(r.dryVariableHourlyCost).toBeGreaterThan(0);
  });

  it('dryVariableHourlyCost = sum of per-hour rate assumptions (independent of flight hours)', () => {
    // engine $300 + APU $40 + airframe $80 + landing $0 + handling $0 + catering $0 = $420
    expect(r.dryVariableHourlyCost).toBeCloseTo(420, 0);
  });

  it('annualCashOperatingCost = $120,000 (fixed costs still apply at zero hours)', () => {
    expect(r.annualCashOperatingCost).toBeCloseTo(120_000, 0);
  });

  it('fiveYearNetCost is finite and positive', () => {
    expect(Number.isFinite(r.fiveYearNetCost)).toBe(true);
    expect(r.fiveYearNetCost).toBeGreaterThan(0);
  });
});

// ─── D010-4: Charter offset — incremental costs deducted ─────────────────────

describe('D010-4 — Charter offset: incremental costs deducted from net revenue', () => {
  // 100 charter hours at $5,000/hr, 20% operator rev-share
  // Fuel: 200 GPH × $5/gal = $1,000/hr
  // Engine reserve: $300/hr; APU: $40/hr; Airframe: $80/hr
  // Total incremental per hour: $1,000 + $300 + $40 + $80 = $1,420/hr
  //
  // grossRevenue = 100 × 5,000 = 500,000
  // operatorShare = 500,000 × 0.20 = 100,000
  // charterNetRevenue = 400,000
  // charterIncrementalCosts = 100 × 1,420 = 142,000
  // netCharterOffset = 400,000 − 142,000 = 258,000
  //
  // OLD formula: 500,000 × (1 − 0.20) = 400,000 — WRONG (omits incremental costs)
  const inputs = buildInputs({
    annualFlightHours: 300,
    charterHoursPerYear: 100,
    charterRatePerHour: 5_000,
    charterManagementFeePct: 20,
    fuelBurnGph: 200,
    fuelPricePerGallon: 5.0,
    engineReservePerHour: 300,
    apuReservePerHour: 40,
    airframeReservePerHour: 80,
  });
  const r = calculateOwnership(inputs);

  it('charterRevenue = $500,000 (100 hrs × $5,000)', () => {
    expect(r.charterRevenue).toBeCloseTo(500_000, 0);
  });

  it('charterIncrementalCosts = $142,000 (100 hrs × $1,420/hr)', () => {
    expect(r.charterIncrementalCosts).toBeCloseTo(142_000, 0);
  });

  it('netCharterOffset = $258,000 (net revenue $400,000 − incremental costs $142,000)', () => {
    expect(r.netCharterOffset).toBeCloseTo(258_000, 0);
  });

  it('netCharterOffset < charterRevenue × (1 − mgmtPct) (old formula was too high)', () => {
    const oldFormula = r.charterRevenue * (1 - 20 / 100);
    expect(r.netCharterOffset).toBeLessThan(oldFormula);
  });

  it('OLD FORMULA WOULD HAVE BEEN $400,000 — new formula is $258,000', () => {
    const oldFormula = 500_000 * (1 - 0.20);
    expect(oldFormula).toBeCloseTo(400_000, 0);
    expect(r.netCharterOffset).toBeCloseTo(258_000, 0);
    expect(r.netCharterOffset).not.toBeCloseTo(oldFormula, -3);
  });
});

describe('D010-4b — Charter offset: zero charter hours produces zero offset', () => {
  const inputs = buildInputs({ charterHoursPerYear: 0, charterRatePerHour: 5_000, charterManagementFeePct: 20 });
  const r = calculateOwnership(inputs);

  it('charterRevenue = 0', () => {
    expect(r.charterRevenue).toBe(0);
  });

  it('netCharterOffset = 0', () => {
    expect(r.netCharterOffset).toBe(0);
  });

  it('charterIncrementalCosts = 0', () => {
    expect(r.charterIncrementalCosts).toBe(0);
  });
});

// ─── D010-5: variableHourlyCostDry computed from per-hour rates ───────────────

describe('D010-5 — variableHourlyCostDry: computed from per-hour rates, not annual/hrs', () => {
  // With engine $300/hr, APU $40/hr, airframe $80/hr, no fuel, no other per-hour costs:
  // dryVariableHourlyCost = 300 + 40 + 80 = 420
  // This must be the same regardless of annualFlightHours.

  const inputs100 = buildInputs({ annualFlightHours: 100, fuelBurnGph: 0, engineReservePerHour: 300, apuReservePerHour: 40, airframeReservePerHour: 80 });
  const inputs300 = buildInputs({ annualFlightHours: 300, fuelBurnGph: 0, engineReservePerHour: 300, apuReservePerHour: 40, airframeReservePerHour: 80 });
  const inputs0 = buildInputs({ annualFlightHours: 0, fuelBurnGph: 0, engineReservePerHour: 300, apuReservePerHour: 40, airframeReservePerHour: 80 });

  const r100 = calculateOwnership(inputs100);
  const r300 = calculateOwnership(inputs300);
  const r0 = calculateOwnership(inputs0);

  it('dryVariableHourlyCost = $420 at 100 hours', () => {
    expect(r100.dryVariableHourlyCost).toBeCloseTo(420, 0);
  });

  it('dryVariableHourlyCost = $420 at 300 hours', () => {
    expect(r300.dryVariableHourlyCost).toBeCloseTo(420, 0);
  });

  it('dryVariableHourlyCost = $420 at 0 hours (not NaN)', () => {
    expect(r0.dryVariableHourlyCost).toBeCloseTo(420, 0);
  });

  it('dryVariableHourlyCost is identical regardless of annualFlightHours', () => {
    expect(r100.dryVariableHourlyCost).toBeCloseTo(r300.dryVariableHourlyCost, 0);
    expect(r100.dryVariableHourlyCost).toBeCloseTo(r0.dryVariableHourlyCost, 0);
  });

  it('wetVariableHourlyCost = dryVariableHourlyCost + fuelBurnGph × fuelPrice', () => {
    const inputs = buildInputs({ annualFlightHours: 300, fuelBurnGph: 200, fuelPricePerGallon: 5.0, engineReservePerHour: 300, apuReservePerHour: 40, airframeReservePerHour: 80 });
    const r = calculateOwnership(inputs);
    // wet = dry + 200 × 5 = 420 + 1000 = 1420
    expect(r.wetVariableHourlyCost).toBeCloseTo(1_420, 0);
    expect(r.wetVariableHourlyCost).toBeCloseTo(r.dryVariableHourlyCost + 200 * 5.0, 0);
  });
});

// ─── D010-6: Comprehensive reconciliation ────────────────────────────────────

describe('D010-6 — Comprehensive reconciliation: all formulas consistent', () => {
  const inputs = buildInputs({
    purchasePrice: 10_000_000,
    financingPct: 50,
    interestRatePct: 6,
    loanTermYears: 10,
    annualOperatingCost: 1_000_000,
    depreciationRatePct: 5.0,
    annualFlightHours: 300,
    charterHoursPerYear: 50,
    charterRatePerHour: 4_000,
    charterManagementFeePct: 25,
  });
  const r = calculateOwnership(inputs);

  it('monthlyOwnershipCost × 12 = annualCashOperatingCost + annualDebtService', () => {
    expect(r.monthlyOwnershipCost * 12).toBeCloseTo(r.annualCashOperatingCost + r.annualDebtService, 0);
  });

  it('annualEconomicCost = annualCashOperatingCost + annualInterestExpense + annualDepreciation + annualOpportunityCost', () => {
    const expected = r.annualCashOperatingCost + r.annualInterestExpense + r.annualDepreciation + r.annualOpportunityCost;
    expect(r.annualEconomicCost).toBeCloseTo(expected, 0);
  });

  it('annualInterestExpense < annualDebtService (interest < total payment)', () => {
    expect(r.annualInterestExpense).toBeLessThan(r.annualDebtService);
    expect(r.annualInterestExpense).toBeGreaterThan(0);
  });

  it('fiveYearNetCost = downPayment + fiveYearTotalCost + fiveYearLoanBalance − fiveYearResaleValue', () => {
    const expected = r.acquisition.downPayment + r.fiveYearTotalCost + r.fiveYearLoanBalance - r.fiveYearResaleValue;
    expect(r.fiveYearNetCost).toBeCloseTo(expected, 0);
  });

  it('tenYearNetCost = downPayment + tenYearTotalCost + tenYearLoanBalance − year10ResaleValue', () => {
    const year10Value = r.yearlyProjection[9].aircraftValue;
    const expected = r.acquisition.downPayment + r.tenYearTotalCost + r.tenYearLoanBalance - year10Value;
    expect(r.tenYearNetCost).toBeCloseTo(expected, 0);
  });

  it('fullyAllocatedHourlyCost = annualCashOperatingCost / annualFlightHours', () => {
    expect(r.fullyAllocatedHourlyCost).toBeCloseTo(r.annualCashOperatingCost / 300, 0);
  });

  it('netCharterOffset ≤ charterRevenue (cannot exceed gross revenue)', () => {
    expect(r.netCharterOffset).toBeLessThanOrEqual(r.charterRevenue);
  });

  it('all result values are finite numbers (no NaN or Infinity)', () => {
    const checks = [
      r.monthlyOwnershipCost, r.annualCashOperatingCost, r.annualDebtService,
      r.annualDepreciation, r.annualOpportunityCost, r.annualInterestExpense,
      r.annualEconomicCost, r.charterRevenue, r.netCharterOffset, r.charterIncrementalCosts,
      r.fiveYearTotalCost, r.tenYearTotalCost, r.fiveYearResaleValue, r.fiveYearLoanBalance,
      r.tenYearLoanBalance, r.fiveYearNetCost, r.tenYearNetCost,
      r.dryVariableHourlyCost, r.wetVariableHourlyCost, r.fullyAllocatedHourlyCost,
    ];
    for (const v of checks) {
      expect(Number.isFinite(v)).toBe(true);
      expect(Number.isNaN(v)).toBe(false);
    }
  });
});

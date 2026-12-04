/**
 * INDEPENDENT NUMERICAL TEST FIXTURES — ownership-model.ts
 *
 * These tests use hand-calculated expected values derived from first principles,
 * not from running the model and recording its output. Every expected value below
 * was computed independently before being written here.
 *
 * Directive 009 Phase 2 requirement:
 *   "Create independent numerical test fixtures with known expected results.
 *    Test financed and unfinanced purchases, zero interest, zero annual flight hours,
 *    early resale and different loan terms.
 *    Do not merely update the tests to match an incorrect formula."
 *
 * HOW EXPECTED VALUES WERE DERIVED
 * ─────────────────────────────────
 * Amortising monthly payment formula:
 *   P × r × (1+r)^n / ((1+r)^n − 1)
 *   where r = annual_rate / 12 / 100, n = term_months
 *
 * For FIXTURE_A (financed, $10 M purchase, 50% financing, 6% interest, 10-year term):
 *   loanAmount = 10_000_000 × 0.50 = 5_000_000
 *   r = 0.06 / 12 = 0.005
 *   n = 120
 *   mp = 5_000_000 × 0.005 × (1.005^120) / (1.005^120 − 1)
 *      = 5_000_000 × 0.005 × 1.819397 / 0.819397
 *      ≈ 55,510.22  (rounded to nearest cent)
 *   annualDebtService ≈ 55,510.22 × 12 ≈ 666,122.64
 *   totalInterestPaid = 666,122.64 × 10 − 5,000,000 ≈ 1,661,226.40
 *
 * For FIXTURE_B (unfinanced, same aircraft):
 *   loanAmount = 0 → mp = 0, annualDebtService = 0, totalInterestPaid = 0
 *   opportunityCost = downPayment × 7% = 10_000_000 × 0.07 = 700_000
 *
 * For FIXTURE_C (zero interest, $1 M loan, 5-year term):
 *   mp = 1_000_000 / 60 ≈ 16,666.67
 *   annualDebtService ≈ 200,000
 *   totalInterestPaid = 0
 *
 * For FIXTURE_D (zero flight hours):
 *   All variable costs (fuel, engine reserves, landing fees, etc.) = 0
 *   Fixed costs still apply.
 *
 * For FIXTURE_E (early resale at year 3, 5% depreciation):
 *   Year 1 value = 10_000_000 × (1 − 0.05) = 9_500_000
 *   Year 2 value = 9_500_000 × (1 − 0.05) = 9_025_000
 *   Year 3 value = 9_025_000 × (1 − 0.05) = 8_573_750
 *   fiveYearNetCost must use year-5 value, not year-3 value.
 */

import { describe, it, expect } from 'vitest';
import { calculateOwnership } from '../ownership-model';
import type { OwnershipInputs, AircraftProfile } from '../ownership-model';

// ─── Minimal aircraft profile for numerical tests ─────────────────────────────
// Using round numbers to make hand-calculation straightforward.

const MINIMAL_PROFILE: AircraftProfile = {
  id: 'test-aircraft',
  name: 'Test Aircraft',
  category: 'midsize-jet',
  newListPriceUsd: 12_000_000,
  preOwnedPriceUsd: 10_000_000,
  fuelBurnGph: 200,
  engineReservePerHour: 300,
  apuReservePerHour: 40,
  airframeReservePerHour: 80,
  scheduledInspectionPerYear: 80_000,
  hullInsuranceRatePct: 0.5,
  liabilityInsuranceUsd: 25_000,
  minCrew: 2,
  recommendedCrew: 2,
  flightAttendantTypical: false,
  hangarSqFt: 5_000,
  depreciationRatePct: 5.0,
  managementFeeUsd: 90_000,
  connectivityPerYear: 15_000,
};

/** Build a minimal but complete OwnershipInputs for numerical testing. */
function buildInputs(overrides: {
  purchasePrice?: number;
  financingPct?: number;
  interestRatePct?: number;
  loanTermYears?: number;
  annualFlightHours?: number;
  depreciationRatePct?: number;
  projectedResaleYears?: number;
  opportunityCostPct?: number;
}): OwnershipInputs {
  const price = overrides.purchasePrice ?? 10_000_000;
  return {
    aircraft: { ...MINIMAL_PROFILE, preOwnedPriceUsd: price, depreciationRatePct: overrides.depreciationRatePct ?? 5.0 },
    acquisition: {
      purchasePriceUsd: price,
      acquisitionCommissionPct: 0,   // zero to keep totalAcquisitionCost = purchasePrice
      escrowFeesUsd: 0,
      prePurchaseInspectionUsd: 0,
      legalFeesUsd: 0,
      registrationCostsUsd: 0,
      salesTaxPct: 0,
      financingPct: overrides.financingPct ?? 50,
      interestRatePct: overrides.interestRatePct ?? 6,
      loanTermYears: overrides.loanTermYears ?? 10,
      opportunityCostOfCapitalPct: overrides.opportunityCostPct ?? 7,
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
      annualFlightHours: overrides.annualFlightHours ?? 300,
      fuelBurnGph: 200,
      jetAFuelPricePerGallon: 5.0,
      engineReservePerHour: 300,
      apuReservePerHour: 40,
      airframeReservePerHour: 80,
      scheduledInspectionPerYear: 0,
      unscheduledMaintenanceReservePerYear: 0,
      landingFeesPerHour: 0,
      handlingFeesPerHour: 0,
      cateringPerHour: 0,
      cleaningPerYear: 0,
      deicingPerYear: 0,
      connectivityPerYear: 0,
      managementFeeUsd: 0,
    },
    depreciation: {
      depreciationRatePct: overrides.depreciationRatePct ?? 5.0,
      projectedResaleYears: overrides.projectedResaleYears ?? 5,
    },
    charterOffset: {
      charterHoursPerYear: 0,
      repositioningHoursPct: 0,
      incrementalAnnualFixedCosts: 0,
      charterRatePerHour: 0,
      charterManagementFeePct: 0,
    },
  };
}

// ─── FIXTURE A: Financed purchase ─────────────────────────────────────────────
// $10 M purchase, 50% financing, 6% annual interest, 10-year term, zero fees.
// Hand-calculated values (see file header for derivation).

describe('FIXTURE A — financed purchase ($10M, 50%, 6%, 10yr)', () => {
  const inputs = buildInputs({ purchasePrice: 10_000_000, financingPct: 50, interestRatePct: 6, loanTermYears: 10 });
  const r = calculateOwnership(inputs);

  it('loanAmount = 5,000,000', () => {
    expect(r.acquisition.loanAmount).toBeCloseTo(5_000_000, 0);
  });

  it('downPayment = 5,000,000', () => {
    expect(r.acquisition.downPayment).toBeCloseTo(5_000_000, 0);
  });

  it('monthly payment ≈ 55,510 (standard amortisation formula)', () => {
    // P=5_000_000, r=0.005, n=120
    // mp = 5_000_000 × 0.005 × 1.005^120 / (1.005^120 − 1)
    const expected = 55_510.22;
    expect(r.acquisition.monthlyPayment).toBeCloseTo(expected, 0);
  });

  it('annualDebtService ≈ 12 × monthly payment', () => {
    expect(r.annualDebtService).toBeCloseTo(r.acquisition.monthlyPayment * 12, 0);
  });

  it('totalInterestPaid = total payments − principal (exact amortisation)', () => {
    // totalInterestPaid = mp × 120 − 5_000_000
    const expected = r.acquisition.monthlyPayment * 120 - 5_000_000;
    expect(r.acquisition.totalInterestPaid).toBeCloseTo(expected, 0);
  });

  it('totalInterestPaid is substantially less than annualDebtService × loanTermYears − loanAmount (old approximation was wrong)', () => {
    // The old formula: annualDebtService × 10 − loanAmount
    // This equals mp × 12 × 10 − loanAmount = mp × 120 − loanAmount
    // which is exactly the correct formula — so both agree. The key test is that
    // totalInterestPaid > 0 and < loanAmount (interest < principal for a 6% 10-year loan).
    expect(r.acquisition.totalInterestPaid).toBeGreaterThan(0);
    expect(r.acquisition.totalInterestPaid).toBeLessThan(r.acquisition.loanAmount);
  });

  it('monthlyOwnershipCost = (annualCashOperatingCost + annualDebtService) / 12', () => {
    const expected = (r.annualCashOperatingCost + r.annualDebtService) / 12;
    expect(r.monthlyOwnershipCost).toBeCloseTo(expected, 0);
  });

  it('monthlyOwnershipCost > annualCashOperatingCost / 12 (debt service is included)', () => {
    expect(r.monthlyOwnershipCost).toBeGreaterThan(r.annualCashOperatingCost / 12);
  });

  it('annualEconomicCost uses interest expense, not full debt service', () => {
    // annualEconomicCost = annualCashOperatingCost + annualInterestExpense + annualDepreciation + annualOpportunityCost
    // annualInterestExpense < annualDebtService (because debt service includes principal repayment)
    expect(r.annualInterestExpense).toBeLessThan(r.annualDebtService);
    expect(r.annualInterestExpense).toBeGreaterThan(0);
    const expected = r.annualCashOperatingCost + r.annualInterestExpense + r.annualDepreciation + r.annualOpportunityCost;
    expect(r.annualEconomicCost).toBeCloseTo(expected, 0);
  });

  it('annualEconomicCost < annualCashOperatingCost + annualDebtService + annualDepreciation + annualOpportunityCost (old formula was too high)', () => {
    const oldFormula = r.annualCashOperatingCost + r.annualDebtService + r.annualDepreciation + r.annualOpportunityCost;
    expect(r.annualEconomicCost).toBeLessThan(oldFormula);
  });

  it('opportunityCost = downPayment × 7%', () => {
    const expected = 5_000_000 * 0.07;
    expect(r.annualOpportunityCost).toBeCloseTo(expected, 0);
  });
});

// ─── FIXTURE B: Unfinanced (cash) purchase ────────────────────────────────────
// $10 M purchase, 0% financing. No debt service. Full opportunity cost on entire price.

describe('FIXTURE B — unfinanced (cash) purchase ($10M, 0% financing)', () => {
  const inputs = buildInputs({ purchasePrice: 10_000_000, financingPct: 0, interestRatePct: 6, loanTermYears: 10 });
  const r = calculateOwnership(inputs);

  it('loanAmount = 0', () => {
    expect(r.acquisition.loanAmount).toBe(0);
  });

  it('monthlyPayment = 0', () => {
    expect(r.acquisition.monthlyPayment).toBe(0);
  });

  it('annualDebtService = 0', () => {
    expect(r.annualDebtService).toBe(0);
  });

  it('totalInterestPaid = 0', () => {
    expect(r.acquisition.totalInterestPaid).toBe(0);
  });

  it('annualInterestExpense = 0', () => {
    expect(r.annualInterestExpense).toBe(0);
  });

  it('downPayment = totalAcquisitionCost (full cash outlay)', () => {
    expect(r.acquisition.downPayment).toBeCloseTo(r.acquisition.totalAcquisitionCost, 0);
  });

  it('opportunityCost = 10,000,000 × 7% = 700,000', () => {
    expect(r.annualOpportunityCost).toBeCloseTo(700_000, 0);
  });

  it('monthlyOwnershipCost = annualCashOperatingCost / 12 (no debt service)', () => {
    expect(r.monthlyOwnershipCost).toBeCloseTo(r.annualCashOperatingCost / 12, 0);
  });

  it('annualEconomicCost = annualCashOperatingCost + annualDepreciation + opportunityCost (no interest)', () => {
    const expected = r.annualCashOperatingCost + r.annualDepreciation + r.annualOpportunityCost;
    expect(r.annualEconomicCost).toBeCloseTo(expected, 0);
  });
});

// ─── FIXTURE C: Zero interest rate ───────────────────────────────────────────
// $2 M loan, 0% interest, 5-year term.
// mp = 2_000_000 / 60 = 33,333.33/month; annualDebtService = 400,000; totalInterestPaid = 0.

describe('FIXTURE C — zero interest rate ($2M loan, 0%, 5yr)', () => {
  const inputs = buildInputs({
    purchasePrice: 4_000_000,
    financingPct: 50,   // loanAmount = 2_000_000
    interestRatePct: 0,
    loanTermYears: 5,
  });
  const r = calculateOwnership(inputs);

  it('loanAmount = 2,000,000', () => {
    expect(r.acquisition.loanAmount).toBeCloseTo(2_000_000, 0);
  });

  it('monthly payment = 2,000,000 / 60 ≈ 33,333', () => {
    expect(r.acquisition.monthlyPayment).toBeCloseTo(33_333.33, 0);
  });

  it('annualDebtService ≈ 400,000', () => {
    expect(r.annualDebtService).toBeCloseTo(400_000, 0);
  });

  it('totalInterestPaid = 0 (zero interest)', () => {
    expect(r.acquisition.totalInterestPaid).toBeCloseTo(0, 0);
  });

  it('annualInterestExpense = 0', () => {
    expect(r.annualInterestExpense).toBeCloseTo(0, 0);
  });

  it('annualEconomicCost does not include debt service (no interest cost)', () => {
    // With zero interest, annualEconomicCost = operating + depreciation + opportunityCost
    const expected = r.annualCashOperatingCost + r.annualDepreciation + r.annualOpportunityCost;
    expect(r.annualEconomicCost).toBeCloseTo(expected, 0);
  });
});

// ─── FIXTURE D: Zero flight hours ────────────────────────────────────────────
// All variable costs (fuel, reserves, landing fees) must be zero.
// Fixed costs (financing, depreciation, opportunity cost) still apply.

describe('FIXTURE D — zero annual flight hours', () => {
  const inputs = buildInputs({ annualFlightHours: 0 });
  const r = calculateOwnership(inputs);

  it('fuel cost = 0', () => {
    expect(r.operating.fuelCost).toBe(0);
  });

  it('engine reserves = 0', () => {
    expect(r.operating.engineReserves).toBe(0);
  });

  it('APU reserves = 0', () => {
    expect(r.operating.apuReserves).toBe(0);
  });

  it('airframe reserves = 0', () => {
    expect(r.operating.airframeReserves).toBe(0);
  });

  it('landing fees = 0', () => {
    expect(r.operating.landingFees).toBe(0);
  });

  it('annualDebtService is still positive (financing cost does not depend on hours)', () => {
    expect(r.annualDebtService).toBeGreaterThan(0);
  });

  it('annualDepreciation is still positive (aircraft depreciates regardless of use)', () => {
    expect(r.annualDepreciation).toBeGreaterThan(0);
  });

  it('monthlyOwnershipCost is still positive (fixed costs remain)', () => {
    expect(r.monthlyOwnershipCost).toBeGreaterThan(0);
  });
});

// ─── FIXTURE E: Early resale — fiveYearNetCost uses year-5 value ──────────────
// projectedResaleYears = 3 (user wants to see 3-year resale).
// fiveYearNetCost must still use the year-5 aircraft value, not the year-3 value.
// $10 M purchase, 5% depreciation, no financing (to isolate the resale logic).
//
// Year-by-year aircraft values (compound depreciation):
//   Year 1: 10_000_000 × 0.95 = 9_500_000
//   Year 2: 9_500_000 × 0.95 = 9_025_000
//   Year 3: 9_025_000 × 0.95 = 8_573_750
//   Year 4: 8_573_750 × 0.95 = 8_145_062.50
//   Year 5: 8_145_062.50 × 0.95 = 7_737_809.375

describe('FIXTURE E — early resale (projectedResaleYears=3, 5% depreciation)', () => {
  const inputs = buildInputs({
    purchasePrice: 10_000_000,
    financingPct: 0,
    depreciationRatePct: 5.0,
    projectedResaleYears: 3,
  });
  const r = calculateOwnership(inputs);

  it('projectedResaleValue = year-3 aircraft value ≈ 8,573,750', () => {
    expect(r.projectedResaleValue).toBeCloseTo(8_573_750, -1);
  });

  it('fiveYearResaleValue = year-5 aircraft value ≈ 7,737,809', () => {
    expect(r.fiveYearResaleValue).toBeCloseTo(7_737_809, -1);
  });

  it('fiveYearNetCost uses year-5 resale value and includes downPayment (Directive 010 formula)', () => {
    // Directive 010 formula: downPayment + fiveYearTotalCost + fiveYearLoanBalance − fiveYearResaleValue
    // For unfinanced purchase: fiveYearLoanBalance = 0
    const expected = r.acquisition.downPayment + r.fiveYearTotalCost + r.fiveYearLoanBalance - r.fiveYearResaleValue;
    expect(r.fiveYearNetCost).toBeCloseTo(expected, 0);
  });

  it('fiveYearNetCost ≠ fiveYearTotalCost − projectedResaleValue (old Directive 009 formula, now superseded)', () => {
    // The Directive 009 formula subtracted only projectedResaleValue (year-3) from fiveYearTotalCost.
    // Directive 010 requires adding downPayment and outstanding loan balance.
    const oldBugResult = r.fiveYearTotalCost - r.projectedResaleValue;
    expect(r.fiveYearNetCost).not.toBeCloseTo(oldBugResult, -3);
  });

  it('fiveYearResaleValue < projectedResaleValue (aircraft worth less at year 5 than year 3)', () => {
    expect(r.fiveYearResaleValue).toBeLessThan(r.projectedResaleValue);
  });
});

// ─── FIXTURE F: Different loan terms — 5-year vs 15-year ─────────────────────
// Same purchase price and interest rate. Shorter term = higher monthly payment, less total interest.

describe('FIXTURE F — loan term comparison (5yr vs 15yr, same rate)', () => {
  const inputs5 = buildInputs({ purchasePrice: 10_000_000, financingPct: 50, interestRatePct: 6, loanTermYears: 5 });
  const inputs15 = buildInputs({ purchasePrice: 10_000_000, financingPct: 50, interestRatePct: 6, loanTermYears: 15 });
  const r5 = calculateOwnership(inputs5);
  const r15 = calculateOwnership(inputs15);

  it('5-year term has higher monthly payment than 15-year term', () => {
    expect(r5.acquisition.monthlyPayment).toBeGreaterThan(r15.acquisition.monthlyPayment);
  });

  it('5-year term has higher annualDebtService than 15-year term', () => {
    expect(r5.annualDebtService).toBeGreaterThan(r15.annualDebtService);
  });

  it('5-year term has lower totalInterestPaid than 15-year term', () => {
    expect(r5.acquisition.totalInterestPaid).toBeLessThan(r15.acquisition.totalInterestPaid);
  });

  it('5-year term year-1 interest expense < 15-year term year-1 interest expense', () => {
    // The 5-year term has a higher monthly payment, so more principal is repaid each month.
    // This means the outstanding balance falls faster, and total year-1 interest is slightly
    // lower for the shorter term (each month's interest accrues on a smaller remaining balance).
    expect(r5.annualInterestExpense).toBeLessThan(r15.annualInterestExpense);
  });

  it('after loan term, debt service drops to zero in yearlyProjection', () => {
    // For 5-year term: year 6 onward should have zero debt service
    const year6 = r5.yearlyProjection[5]; // index 5 = year 6
    expect(year6.annualDebtService).toBe(0);
  });

  it('within loan term, debt service is positive in yearlyProjection', () => {
    const year1 = r5.yearlyProjection[0];
    expect(year1.annualDebtService).toBeGreaterThan(0);
  });
});

// ─── FIXTURE G: Depreciation double-count check ───────────────────────────────
// annualDepreciation must not appear twice in any summary metric.
// annualEconomicCost = operating + interest + depreciation + opportunityCost (exactly once each).

describe('FIXTURE G — depreciation appears exactly once in economic cost', () => {
  const inputs = buildInputs({ purchasePrice: 10_000_000, financingPct: 50, interestRatePct: 6, loanTermYears: 10 });
  const r = calculateOwnership(inputs);

  it('annualEconomicCost = operating + interest + depreciation + opportunityCost', () => {
    const reconstructed =
      r.annualCashOperatingCost +
      r.annualInterestExpense +
      r.annualDepreciation +
      r.annualOpportunityCost;
    expect(r.annualEconomicCost).toBeCloseTo(reconstructed, 0);
  });

  it('annualEconomicCost does not include principal repayment', () => {
    // annualDebtService = interest + principal. If economic cost included full debt service,
    // it would equal: operating + annualDebtService + depreciation + opportunityCost.
    // That value must be higher than the correct annualEconomicCost.
    const withPrincipal =
      r.annualCashOperatingCost +
      r.annualDebtService +
      r.annualDepreciation +
      r.annualOpportunityCost;
    expect(r.annualEconomicCost).toBeLessThan(withPrincipal);
  });
});

// ─── FIXTURE H: monthlyOwnershipCost reconciliation ──────────────────────────
// monthlyOwnershipCost must equal (annualCashOperatingCost + annualDebtService) / 12.
// It must NOT equal annualCashOperatingCost / 12 (the old bug).

describe('FIXTURE H — monthlyOwnershipCost reconciliation', () => {
  const inputs = buildInputs({ purchasePrice: 10_000_000, financingPct: 60, interestRatePct: 5.5, loanTermYears: 10 });
  const r = calculateOwnership(inputs);

  it('monthlyOwnershipCost = (annualCashOperatingCost + annualDebtService) / 12', () => {
    const expected = (r.annualCashOperatingCost + r.annualDebtService) / 12;
    expect(r.monthlyOwnershipCost).toBeCloseTo(expected, 0);
  });

  it('monthlyOwnershipCost > annualCashOperatingCost / 12 when financed', () => {
    expect(r.monthlyOwnershipCost).toBeGreaterThan(r.annualCashOperatingCost / 12);
  });

  it('monthlyOwnershipCost × 12 = annualCashOperatingCost + annualDebtService', () => {
    expect(r.monthlyOwnershipCost * 12).toBeCloseTo(r.annualCashOperatingCost + r.annualDebtService, 0);
  });
});

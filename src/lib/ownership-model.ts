/**
 * Ownership Intelligence — core financial model
 * All figures are illustrative estimates unless explicitly marked as confirmed quotations.
 * Nothing here constitutes a guarantee of operating expenses, future aircraft values,
 * or investment returns.
 */

export const OWNERSHIP_VALUE_STATUS = {
  verified: 'Verified quotation',
  user: 'Customer-entered assumption',
  estimate: 'Illustrative estimate',
  profile: 'Profile default — not manufacturer-verified',
} as const;

export type OwnershipValueStatus = keyof typeof OWNERSHIP_VALUE_STATUS;

// ─── Aircraft type profiles ───────────────────────────────────────────────────

export type AircraftCategory =
  | 'light-jet'
  | 'midsize-jet'
  | 'super-midsize-jet'
  | 'large-cabin-jet'
  | 'ultra-long-range-jet';

export interface AircraftProfile {
  id: string;
  name: string;
  category: AircraftCategory;
  /** Typical new list price USD */
  newListPriceUsd: number;
  /** Typical pre-owned market price USD (current vintage) */
  preOwnedPriceUsd: number;
  /** Fuel burn GPH at typical cruise */
  fuelBurnGph: number;
  /** Engine maintenance reserve per hour USD */
  engineReservePerHour: number;
  /** APU maintenance reserve per hour USD */
  apuReservePerHour: number;
  /** Airframe maintenance reserve per hour USD */
  airframeReservePerHour: number;
  /** Scheduled inspection cost per year USD */
  scheduledInspectionPerYear: number;
  /** Annual hull insurance rate (% of hull value) */
  hullInsuranceRatePct: number;
  /** Annual liability insurance USD */
  liabilityInsuranceUsd: number;
  /** Minimum certified crew (captain + FO) */
  minCrew: number;
  /** Recommended crew for typical ops */
  recommendedCrew: number;
  /** Whether flight attendant is typical */
  flightAttendantTypical: boolean;
  /** Typical hangar footprint sq ft */
  hangarSqFt: number;
  /** Annual depreciation rate (% of current value) — first 5 years */
  depreciationRatePct: number;
  /** Annual management fee USD */
  managementFeeUsd: number;
  /** Connectivity subscription per year USD */
  connectivityPerYear: number;
}

export const AIRCRAFT_PROFILES: AircraftProfile[] = [
  {
    id: 'citation-latitude',
    name: 'Cessna Citation Latitude',
    category: 'super-midsize-jet',
    newListPriceUsd: 17_500_000,
    preOwnedPriceUsd: 14_000_000,
    fuelBurnGph: 210,
    engineReservePerHour: 320,
    apuReservePerHour: 45,
    airframeReservePerHour: 85,
    scheduledInspectionPerYear: 95_000,
    hullInsuranceRatePct: 0.55,
    liabilityInsuranceUsd: 28_000,
    minCrew: 2,
    recommendedCrew: 2,
    flightAttendantTypical: false,
    hangarSqFt: 5_200,
    depreciationRatePct: 6.5,
    managementFeeUsd: 96_000,
    connectivityPerYear: 18_000,
  },
  {
    id: 'challenger-3500',
    name: 'Bombardier Challenger 3500',
    category: 'super-midsize-jet',
    newListPriceUsd: 26_900_000,
    preOwnedPriceUsd: 22_000_000,
    fuelBurnGph: 240,
    engineReservePerHour: 380,
    apuReservePerHour: 50,
    airframeReservePerHour: 95,
    scheduledInspectionPerYear: 115_000,
    hullInsuranceRatePct: 0.52,
    liabilityInsuranceUsd: 30_000,
    minCrew: 2,
    recommendedCrew: 2,
    flightAttendantTypical: true,
    hangarSqFt: 6_000,
    depreciationRatePct: 6.0,
    managementFeeUsd: 108_000,
    connectivityPerYear: 22_000,
  },
  {
    id: 'g280',
    name: 'Gulfstream G280',
    category: 'super-midsize-jet',
    newListPriceUsd: 25_500_000,
    preOwnedPriceUsd: 20_000_000,
    fuelBurnGph: 230,
    engineReservePerHour: 360,
    apuReservePerHour: 48,
    airframeReservePerHour: 90,
    scheduledInspectionPerYear: 110_000,
    hullInsuranceRatePct: 0.53,
    liabilityInsuranceUsd: 29_000,
    minCrew: 2,
    recommendedCrew: 2,
    flightAttendantTypical: false,
    hangarSqFt: 5_800,
    depreciationRatePct: 6.2,
    managementFeeUsd: 102_000,
    connectivityPerYear: 20_000,
  },
  {
    id: 'g500',
    name: 'Gulfstream G500',
    category: 'large-cabin-jet',
    newListPriceUsd: 48_500_000,
    preOwnedPriceUsd: 40_000_000,
    fuelBurnGph: 310,
    engineReservePerHour: 520,
    apuReservePerHour: 60,
    airframeReservePerHour: 120,
    scheduledInspectionPerYear: 165_000,
    hullInsuranceRatePct: 0.48,
    liabilityInsuranceUsd: 38_000,
    minCrew: 2,
    recommendedCrew: 3,
    flightAttendantTypical: true,
    hangarSqFt: 7_500,
    depreciationRatePct: 5.5,
    managementFeeUsd: 144_000,
    connectivityPerYear: 28_000,
  },
  {
    id: 'g600',
    name: 'Gulfstream G600',
    category: 'large-cabin-jet',
    newListPriceUsd: 54_500_000,
    preOwnedPriceUsd: 46_000_000,
    fuelBurnGph: 330,
    engineReservePerHour: 560,
    apuReservePerHour: 62,
    airframeReservePerHour: 130,
    scheduledInspectionPerYear: 175_000,
    hullInsuranceRatePct: 0.47,
    liabilityInsuranceUsd: 40_000,
    minCrew: 2,
    recommendedCrew: 3,
    flightAttendantTypical: true,
    hangarSqFt: 8_000,
    depreciationRatePct: 5.2,
    managementFeeUsd: 156_000,
    connectivityPerYear: 30_000,
  },
  {
    id: 'g650er',
    name: 'Gulfstream G650ER',
    category: 'ultra-long-range-jet',
    newListPriceUsd: 71_000_000,
    preOwnedPriceUsd: 55_000_000,
    fuelBurnGph: 380,
    engineReservePerHour: 680,
    apuReservePerHour: 70,
    airframeReservePerHour: 150,
    scheduledInspectionPerYear: 210_000,
    hullInsuranceRatePct: 0.44,
    liabilityInsuranceUsd: 48_000,
    minCrew: 2,
    recommendedCrew: 4,
    flightAttendantTypical: true,
    hangarSqFt: 9_500,
    depreciationRatePct: 4.8,
    managementFeeUsd: 192_000,
    connectivityPerYear: 36_000,
  },
  {
    id: 'g700',
    name: 'Gulfstream G700',
    category: 'ultra-long-range-jet',
    newListPriceUsd: 78_000_000,
    preOwnedPriceUsd: 68_000_000,
    fuelBurnGph: 400,
    engineReservePerHour: 720,
    apuReservePerHour: 72,
    airframeReservePerHour: 160,
    scheduledInspectionPerYear: 225_000,
    hullInsuranceRatePct: 0.43,
    liabilityInsuranceUsd: 52_000,
    minCrew: 2,
    recommendedCrew: 4,
    flightAttendantTypical: true,
    hangarSqFt: 10_000,
    depreciationRatePct: 4.5,
    managementFeeUsd: 204_000,
    connectivityPerYear: 40_000,
  },
  {
    id: 'global-7500',
    name: 'Bombardier Global 7500',
    category: 'ultra-long-range-jet',
    newListPriceUsd: 75_000_000,
    preOwnedPriceUsd: 64_000_000,
    fuelBurnGph: 390,
    engineReservePerHour: 700,
    apuReservePerHour: 70,
    airframeReservePerHour: 155,
    scheduledInspectionPerYear: 220_000,
    hullInsuranceRatePct: 0.44,
    liabilityInsuranceUsd: 50_000,
    minCrew: 2,
    recommendedCrew: 4,
    flightAttendantTypical: true,
    hangarSqFt: 10_500,
    depreciationRatePct: 4.6,
    managementFeeUsd: 198_000,
    connectivityPerYear: 38_000,
  },
  {
    id: 'falcon-8x',
    name: 'Dassault Falcon 8X',
    category: 'ultra-long-range-jet',
    newListPriceUsd: 58_000_000,
    preOwnedPriceUsd: 48_000_000,
    fuelBurnGph: 350,
    engineReservePerHour: 620,
    apuReservePerHour: 65,
    airframeReservePerHour: 140,
    scheduledInspectionPerYear: 190_000,
    hullInsuranceRatePct: 0.46,
    liabilityInsuranceUsd: 44_000,
    minCrew: 2,
    recommendedCrew: 3,
    flightAttendantTypical: true,
    hangarSqFt: 9_000,
    depreciationRatePct: 5.0,
    managementFeeUsd: 180_000,
    connectivityPerYear: 34_000,
  },
];

// ─── Input assumptions ────────────────────────────────────────────────────────

export interface AcquisitionInputs {
  purchasePriceUsd: number;
  acquisitionCommissionPct: number;
  escrowFeesUsd: number;
  prePurchaseInspectionUsd: number;
  legalFeesUsd: number;
  registrationCostsUsd: number;
  salesTaxPct: number;
  financingPct: number;
  interestRatePct: number;
  loanTermYears: number;
  opportunityCostOfCapitalPct: number;
}

export interface CrewInputs {
  captainSalaryUsd: number;
  firstOfficerSalaryUsd: number;
  additionalPilots: number;
  additionalPilotSalaryUsd: number;
  flightAttendants: number;
  flightAttendantSalaryUsd: number;
  contractCrewCostPerYear: number;
  payrollTaxRatePct: number;
  benefitsRatePct: number;
  recurrentTrainingPerCrewUsd: number;
  travelAccommodationPerYear: number;
}

export interface InsuranceInputs {
  hullInsuranceRatePct: number;
  liabilityInsuranceUsd: number;
  charterCoverageUsd: number;
  internationalCoverageUsd: number;
  otherInsuranceUsd: number;
}

export interface HangarInputs {
  monthlyHangarCostUsd: number;
  airportFeePerYear: number;
  groundHandlingPerYear: number;
}

export interface OperatingInputs {
  annualFlightHours: number;
  fuelBurnGph: number;
  jetAFuelPricePerGallon: number;
  engineReservePerHour: number;
  apuReservePerHour: number;
  airframeReservePerHour: number;
  scheduledInspectionPerYear: number;
  unscheduledMaintenanceReservePerYear: number;
  landingFeesPerHour: number;
  handlingFeesPerHour: number;
  cateringPerHour: number;
  cleaningPerYear: number;
  deicingPerYear: number;
  connectivityPerYear: number;
  managementFeeUsd: number;
}

export interface DepreciationInputs {
  depreciationRatePct: number;
  projectedResaleYears: number;
}

/**
 * Charter offset inputs — unified with charter-model.ts methodology.
 *
 * annualFlightHours in OperatingInputs represents PERSONAL flight hours only.
 * Charter hours are tracked separately here and represent BILLABLE hours sold to charter customers.
 * Total aircraft utilization = personal hours + billable charter hours + repositioning hours.
 *
 * netCharterContribution may be negative when incremental costs exceed charter revenue.
 * Negative contributions are accurately reflected as additional ownership expenses.
 */
export interface CharterOffsetInputs {
  /** Billable charter hours sold to customers per year (not personal hours) */
  charterHoursPerYear: number;
  /** Gross charter rate charged to customers per hour (USD) */
  charterRatePerHour: number;
  /** Operator revenue share as % of gross revenue (e.g. 20 = operator keeps 20%) */
  charterManagementFeePct: number;
  /**
   * Repositioning hours per year as % of billable charter hours (e.g. 20 = 20% additional
   * ferry/repositioning flights). These generate costs but no revenue.
   */
  repositioningHoursPct: number;
  /**
   * Additional annual fixed costs incurred specifically because of charter operations:
   * commercial insurance premium increment, charter listing/marketing fees, compliance costs.
   * Do NOT include costs already in the ownership baseline (crew, hangar, management fee).
   */
  incrementalAnnualFixedCosts: number;
}

export interface OwnershipInputs {
  aircraft: AircraftProfile;
  acquisition: AcquisitionInputs;
  crew: CrewInputs;
  insurance: InsuranceInputs;
  hangar: HangarInputs;
  operating: OperatingInputs;
  depreciation: DepreciationInputs;
  charterOffset: CharterOffsetInputs;
}

// ─── Results ──────────────────────────────────────────────────────────────────

export interface AcquisitionCosts {
  purchasePrice: number;
  commission: number;
  escrowFees: number;
  prePurchaseInspection: number;
  legalFees: number;
  registrationCosts: number;
  salesTax: number;
  totalAcquisitionCost: number;
  downPayment: number;
  loanAmount: number;
  monthlyPayment: number;
  annualDebtService: number;
  totalInterestPaid: number;
}

export interface AnnualCrewCosts {
  captainSalary: number;
  firstOfficerSalary: number;
  additionalPilotsSalary: number;
  flightAttendantsSalary: number;
  contractCrew: number;
  payrollTaxes: number;
  benefits: number;
  recurrentTraining: number;
  travelAccommodation: number;
  totalCrewCost: number;
}

export interface AnnualInsuranceCosts {
  hullInsurance: number;
  liabilityInsurance: number;
  charterCoverage: number;
  internationalCoverage: number;
  otherInsurance: number;
  totalInsuranceCost: number;
}

export interface AnnualHangarCosts {
  hangar: number;
  airportFees: number;
  groundHandling: number;
  totalHangarCost: number;
}

export interface AnnualOperatingCosts {
  fuelCost: number;
  engineReserves: number;
  apuReserves: number;
  airframeReserves: number;
  scheduledInspections: number;
  unscheduledMaintenance: number;
  landingFees: number;
  handlingFees: number;
  catering: number;
  cleaning: number;
  deicing: number;
  connectivity: number;
  managementFee: number;
  totalOperatingCost: number;
}

export interface OwnershipResults {
  acquisition: AcquisitionCosts;
  crew: AnnualCrewCosts;
  insurance: AnnualInsuranceCosts;
  hangar: AnnualHangarCosts;
  operating: AnnualOperatingCosts;

  // Summary metrics
  annualFixedCosts: number;
  dryVariableHourlyCost: number;
  wetVariableHourlyCost: number;
  fullyAllocatedHourlyCost: number;
  /** Total monthly cash requirement: operating costs + debt service */
  monthlyOwnershipCost: number;
  /** Annual cash operating costs (crew + insurance + hangar + operating). Excludes debt service. */
  annualCashOperatingCost: number;
  annualDebtService: number;
  annualDepreciation: number;
  annualOpportunityCost: number;
  /** Interest portion of year-1 debt service (principal repayment is not an economic expense) */
  annualInterestExpense: number;
  /** Economic cost: operating + interest (not principal) + depreciation + opportunity cost */
  annualEconomicCost: number;

  // Charter offset — full breakdown (mirrors charter-model.ts methodology)
  charterRevenue: number;
  /** Operator revenue share deducted from gross revenue */
  charterOperatorShare: number;
  /** Net revenue after operator rev-share */
  charterNetRevenue: number;
  /** Incremental per-hour costs on billable + repositioning hours (fuel, engine, APU, airframe) */
  charterIncrementalHourlyCosts: number;
  /** Repositioning hours per year (repositioningHoursPct × charterHoursPerYear / 100) */
  charterRepositioningHours: number;
  /** Incremental annual fixed costs (commercial insurance, listing fees, compliance) */
  charterIncrementalFixedCosts: number;
  /**
   * Net charter contribution = charterNetRevenue − all incremental costs.
   * MAY BE NEGATIVE when charter operations generate a loss.
   * A negative value increases effective ownership cost.
   */
  netCharterOffset: number;

  // Multi-year projections
  fiveYearTotalCost: number;
  tenYearTotalCost: number;
  /** Resale value at the user-selected projectedResaleYears */
  projectedResaleValue: number;
  /** Resale value at exactly year 5 — used for the 5-year net cost calculation */
  fiveYearResaleValue: number;
  /** Outstanding loan principal at end of year 5 (cash obligation at sale) */
  fiveYearLoanBalance: number;
  /** Outstanding loan principal at end of year 10 */
  tenYearLoanBalance: number;
  /**
   * Net cash ownership cost over 5 years:
   * downPayment + cumulative(operating + debt service) + outstanding loan balance − resale proceeds.
   * This is the total cash the owner is out of pocket after selling the aircraft at year 5.
   */
  fiveYearNetCost: number;
  /** Net cash ownership cost over 10 years (same formula as fiveYearNetCost). */
  tenYearNetCost: number;
  /** Total incremental costs of charter operations (hourly + repositioning + fixed) */
  charterIncrementalCosts: number;
  /**
   * Depreciation rate applied in years 6–10 as a fraction of the years 1–5 rate.
   * Default: 0.70 (30% slowdown). Disclosed to the user; not currently user-editable.
   */
  depreciationSlowdownFactor: number;
  /** Depreciation rate applied in years 1–5 (user input) */
  depreciationRatePct: number;
  /** Depreciation rate applied in years 6–10 (depreciationRatePct × depreciationSlowdownFactor) */
  depreciationRatePctYears6to10: number;

  // Year-by-year for charts — with and without charter offset
  yearlyProjection: YearlyProjection[];
}

export interface YearlyProjection {
  year: number;
  aircraftValue: number;
  annualCashCost: number;
  annualDebtService: number;
  annualDepreciation: number;
  cumulativeCost: number;
  cumulativeNetCost: number;
}

// ─── Calculator ───────────────────────────────────────────────────────────────

/**
 * Standard amortising monthly payment (principal + interest).
 * Returns 0 when loanAmount is 0 or termYears is 0.
 */
function monthlyPayment(principal: number, annualRatePct: number, termYears: number): number {
  if (principal <= 0 || termYears <= 0) return 0;
  if (annualRatePct === 0) return principal / (termYears * 12);
  const r = annualRatePct / 100 / 12;
  const n = termYears * 12;
  return (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
}

/**
 * Compute the exact total interest paid over the full amortisation schedule.
 * Sum of (payment - principal_reduction) for every period.
 */
function totalInterestOverTerm(principal: number, annualRatePct: number, termYears: number): number {
  if (principal <= 0 || termYears <= 0) return 0;
  if (annualRatePct === 0) return 0;
  const mp = monthlyPayment(principal, annualRatePct, termYears);
  const n = termYears * 12;
  return mp * n - principal;
}

/**
 * For a given loan, return the interest portion of payments in year Y (1-indexed).
 * This is used to separate interest expense (economic cost) from principal repayment
 * (balance-sheet transfer, not an economic expense).
 */
function annualInterestInYear(
  principal: number,
  annualRatePct: number,
  termYears: number,
  year: number,
): number {
  if (principal <= 0 || termYears <= 0 || annualRatePct === 0) return 0;
  const r = annualRatePct / 100 / 12;
  const mp = monthlyPayment(principal, annualRatePct, termYears);
  let balance = principal;
  let interestThisYear = 0;
  const startMonth = (year - 1) * 12 + 1;
  const endMonth = year * 12;
  for (let m = 1; m <= endMonth; m++) {
    const interestPayment = balance * r;
    const principalPayment = mp - interestPayment;
    if (m >= startMonth) interestThisYear += interestPayment;
    balance -= principalPayment;
    if (balance < 0) break;
  }
  return interestThisYear;
}

export function calculateOwnership(inputs: OwnershipInputs): OwnershipResults {
  const { acquisition: acq, crew, insurance, hangar, operating, depreciation, charterOffset } = inputs;

  // ── Acquisition ──
  const commission = acq.purchasePriceUsd * (acq.acquisitionCommissionPct / 100);
  const salesTax = acq.purchasePriceUsd * (acq.salesTaxPct / 100);
  const totalAcquisitionCost =
    acq.purchasePriceUsd +
    commission +
    acq.escrowFeesUsd +
    acq.prePurchaseInspectionUsd +
    acq.legalFeesUsd +
    acq.registrationCostsUsd +
    salesTax;
  const downPayment = totalAcquisitionCost * (1 - acq.financingPct / 100);
  const loanAmount = totalAcquisitionCost * (acq.financingPct / 100);
  const mp = loanAmount > 0 ? monthlyPayment(loanAmount, acq.interestRatePct, acq.loanTermYears) : 0;
  const annualDebtService = mp * 12;
  // Exact total interest: sum of all interest payments across the full amortisation schedule.
  const totalInterestPaid = totalInterestOverTerm(loanAmount, acq.interestRatePct, acq.loanTermYears);

  const acquisitionResult: AcquisitionCosts = {
    purchasePrice: acq.purchasePriceUsd,
    commission,
    escrowFees: acq.escrowFeesUsd,
    prePurchaseInspection: acq.prePurchaseInspectionUsd,
    legalFees: acq.legalFeesUsd,
    registrationCosts: acq.registrationCostsUsd,
    salesTax,
    totalAcquisitionCost,
    downPayment,
    loanAmount,
    monthlyPayment: mp,
    annualDebtService,
    totalInterestPaid,
  };

  // ── Crew ──
  const totalCrewHeadcount =
    2 + // captain + FO always
    crew.additionalPilots +
    crew.flightAttendants;
  const baseSalaries =
    crew.captainSalaryUsd +
    crew.firstOfficerSalaryUsd +
    crew.additionalPilots * crew.additionalPilotSalaryUsd +
    crew.flightAttendants * crew.flightAttendantSalaryUsd +
    crew.contractCrewCostPerYear;
  const payrollTaxes = (crew.captainSalaryUsd + crew.firstOfficerSalaryUsd + crew.additionalPilots * crew.additionalPilotSalaryUsd + crew.flightAttendants * crew.flightAttendantSalaryUsd) * (crew.payrollTaxRatePct / 100);
  const benefits = (crew.captainSalaryUsd + crew.firstOfficerSalaryUsd + crew.additionalPilots * crew.additionalPilotSalaryUsd + crew.flightAttendants * crew.flightAttendantSalaryUsd) * (crew.benefitsRatePct / 100);
  const recurrentTraining = totalCrewHeadcount * crew.recurrentTrainingPerCrewUsd;

  const crewResult: AnnualCrewCosts = {
    captainSalary: crew.captainSalaryUsd,
    firstOfficerSalary: crew.firstOfficerSalaryUsd,
    additionalPilotsSalary: crew.additionalPilots * crew.additionalPilotSalaryUsd,
    flightAttendantsSalary: crew.flightAttendants * crew.flightAttendantSalaryUsd,
    contractCrew: crew.contractCrewCostPerYear,
    payrollTaxes,
    benefits,
    recurrentTraining,
    travelAccommodation: crew.travelAccommodationPerYear,
    totalCrewCost: baseSalaries + payrollTaxes + benefits + recurrentTraining + crew.travelAccommodationPerYear,
  };

  // ── Insurance ──
  const hullInsurance = acq.purchasePriceUsd * (insurance.hullInsuranceRatePct / 100);
  const insuranceResult: AnnualInsuranceCosts = {
    hullInsurance,
    liabilityInsurance: insurance.liabilityInsuranceUsd,
    charterCoverage: insurance.charterCoverageUsd,
    internationalCoverage: insurance.internationalCoverageUsd,
    otherInsurance: insurance.otherInsuranceUsd,
    totalInsuranceCost:
      hullInsurance +
      insurance.liabilityInsuranceUsd +
      insurance.charterCoverageUsd +
      insurance.internationalCoverageUsd +
      insurance.otherInsuranceUsd,
  };

  // ── Hangar ──
  const hangarResult: AnnualHangarCosts = {
    hangar: hangar.monthlyHangarCostUsd * 12,
    airportFees: hangar.airportFeePerYear,
    groundHandling: hangar.groundHandlingPerYear,
    totalHangarCost: hangar.monthlyHangarCostUsd * 12 + hangar.airportFeePerYear + hangar.groundHandlingPerYear,
  };

  // ── Operating ──
  const hrs = operating.annualFlightHours;
  const fuelCost = hrs * operating.fuelBurnGph * operating.jetAFuelPricePerGallon;
  const engineReserves = hrs * operating.engineReservePerHour;
  const apuReserves = hrs * operating.apuReservePerHour;
  const airframeReserves = hrs * operating.airframeReservePerHour;
  const landingFees = hrs * operating.landingFeesPerHour;
  const handlingFees = hrs * operating.handlingFeesPerHour;
  const catering = hrs * operating.cateringPerHour;

  const operatingResult: AnnualOperatingCosts = {
    fuelCost,
    engineReserves,
    apuReserves,
    airframeReserves,
    scheduledInspections: operating.scheduledInspectionPerYear,
    unscheduledMaintenance: operating.unscheduledMaintenanceReservePerYear,
    landingFees,
    handlingFees,
    catering,
    cleaning: operating.cleaningPerYear,
    deicing: operating.deicingPerYear,
    connectivity: operating.connectivityPerYear,
    managementFee: operating.managementFeeUsd,
    totalOperatingCost:
      fuelCost +
      engineReserves +
      apuReserves +
      airframeReserves +
      operating.scheduledInspectionPerYear +
      operating.unscheduledMaintenanceReservePerYear +
      landingFees +
      handlingFees +
      catering +
      operating.cleaningPerYear +
      operating.deicingPerYear +
      operating.connectivityPerYear +
      operating.managementFeeUsd,
  };

  // ── Annual cash operating cost (declared first — used by hourly cost calculations below) ──
  // This is the total annual cash outflow for operations: crew + insurance + hangar + all operating.
  // It excludes debt service (a financing cash flow, not an operating expense).
  const annualCashOperatingCost =
    crewResult.totalCrewCost +
    insuranceResult.totalInsuranceCost +
    hangarResult.totalHangarCost +
    operatingResult.totalOperatingCost;

  // ── Summary metrics ──
  // annualFixedCosts: the fixed sub-components of annualCashOperatingCost.
  // Crew, insurance, hangar are entirely fixed.
  // Within operating costs, the fixed portion is: scheduled inspections, unscheduled maintenance
  // reserve, cleaning, deicing, connectivity, and management fee.
  // Variable portion (hour-dependent): fuel, engine/APU/airframe reserves, landing fees, handling, catering.
  const annualFixedCosts =
    crewResult.totalCrewCost +
    insuranceResult.totalInsuranceCost +
    hangarResult.totalHangarCost +
    operating.scheduledInspectionPerYear +
    operating.unscheduledMaintenanceReservePerYear +
    operating.cleaningPerYear +
    operating.deicingPerYear +
    operating.connectivityPerYear +
    operating.managementFeeUsd;

  // Variable hourly costs: computed directly from per-hour rate assumptions — not divided from
  // annual totals — so they are valid and meaningful even when annualFlightHours = 0.
  const variableHourlyCostDry =
    operating.engineReservePerHour +
    operating.apuReservePerHour +
    operating.airframeReservePerHour +
    operating.landingFeesPerHour +
    operating.handlingFeesPerHour +
    operating.cateringPerHour;
  const variableHourlyCostWet = variableHourlyCostDry + operating.fuelBurnGph * operating.jetAFuelPricePerGallon;

  // Fully allocated cash operating cost per hour = annualCashOperatingCost ÷ hours.
  // Returns 0 (not NaN/Infinity) when annualFlightHours = 0 — display as "N/A" in the UI.
  const fullyAllocatedHourlyCost = hrs > 0 ? annualCashOperatingCost / hrs : 0;

  const annualDepreciation = acq.purchasePriceUsd * (depreciation.depreciationRatePct / 100);
  const annualOpportunityCost = downPayment * (acq.opportunityCostOfCapitalPct / 100);

  // Economic cost separates interest expense (a true cost) from principal repayment
  // (a balance-sheet transfer — not an economic expense). annualDebtService includes both;
  // only the interest portion belongs in economic cost.
  const annualInterestExpense = annualInterestInYear(loanAmount, acq.interestRatePct, acq.loanTermYears, 1);
  const annualEconomicCost =
    annualCashOperatingCost + annualInterestExpense + annualDepreciation + annualOpportunityCost;

  // ── Charter offset (Directive 011 — unified with charter-model.ts methodology) ──
  //
  // annualFlightHours (OperatingInputs) = PERSONAL hours only.
  // charterHoursPerYear = BILLABLE charter hours sold to customers.
  // Repositioning hours = charterHoursPerYear × (repositioningHoursPct / 100).
  // Total aircraft utilization = personal + billable + repositioning.
  //
  // netCharterContribution MAY BE NEGATIVE when incremental costs exceed charter revenue.
  // Negative contributions are accurately reflected as additional ownership expenses.
  // The Math.max(0, ...) clamp has been removed per Directive 011.
  //
  // Incremental costs included:
  //   - Fuel on billable charter hours AND repositioning hours
  //   - Engine, APU, airframe reserves on billable + repositioning hours
  //   - Landing fees, handling fees, catering on billable hours
  //   - Repositioning fuel (same per-hour rate as charter fuel)
  //   - Additional annual fixed costs (commercial insurance, listing fees, compliance)
  //
  // Costs NOT included (already in ownership baseline, no double-counting):
  //   - Crew salaries (already in annualCashOperatingCost)
  //   - Hangar (already in annualCashOperatingCost)
  //   - Management fee (already in annualCashOperatingCost)
  //   - Scheduled inspections (already in annualCashOperatingCost)
  const charterBillableHours = charterOffset.charterHoursPerYear;
  const charterRepositioningHours = charterBillableHours * (charterOffset.repositioningHoursPct / 100);
  const charterRevenue = charterBillableHours * charterOffset.charterRatePerHour;
  const charterOperatorShare = charterRevenue * (charterOffset.charterManagementFeePct / 100);
  const charterNetRevenue = charterRevenue - charterOperatorShare;

  // Per-hour incremental costs on billable hours (fuel + reserves + variable ops)
  const charterPerHourIncremental =
    operating.fuelBurnGph * operating.jetAFuelPricePerGallon +
    operating.engineReservePerHour +
    operating.apuReservePerHour +
    operating.airframeReservePerHour +
    operating.landingFeesPerHour +
    operating.handlingFeesPerHour +
    operating.cateringPerHour;

  // Repositioning costs: fuel + reserves only (no landing/handling/catering on ferry flights)
  const charterRepositioningPerHour =
    operating.fuelBurnGph * operating.jetAFuelPricePerGallon +
    operating.engineReservePerHour +
    operating.apuReservePerHour +
    operating.airframeReservePerHour;

  const charterIncrementalHourlyCosts =
    charterBillableHours * charterPerHourIncremental +
    charterRepositioningHours * charterRepositioningPerHour;

  const charterIncrementalFixedCosts = charterOffset.incrementalAnnualFixedCosts;

  const charterIncrementalCosts = charterIncrementalHourlyCosts + charterIncrementalFixedCosts;

  // Net charter contribution — NO Math.max(0, ...) clamp.
  // Negative = charter operations cost more than they earn; this increases effective ownership cost.
  const netCharterOffset = charterNetRevenue - charterIncrementalCosts;

  // ── Depreciation disclosure ──
  // Years 1–5: user-specified rate. Years 6–10: rate × slowdownFactor.
  // This assumption is disclosed in the UI. Default factor = 0.70 (30% slowdown).
  const DEPRECIATION_SLOWDOWN_FACTOR = 0.70;
  const depRateYears1to5 = depreciation.depreciationRatePct;
  const depRateYears6to10 = depRateYears1to5 * DEPRECIATION_SLOWDOWN_FACTOR;

  // ── Multi-year projections ──
  // Net cash ownership cost formula (Directive 010):
  //   Initial acquisition cash outlay (downPayment)
  //   + cumulative annual operating costs
  //   + cumulative debt service payments
  //   + outstanding loan balance at time of sale
  //   − aircraft resale proceeds
  //
  // cumulativeCost: operating + debt service (no charter offset, no downPayment)
  // cumulativeNetCost: operating + debt service − netCharterOffset (charter losses increase cost)
  const yearlyProjection: YearlyProjection[] = [];
  let cumulativeCost = 0;
  let cumulativeNetCost = 0;
  let currentValue = acq.purchasePriceUsd;

  for (let y = 1; y <= 10; y++) {
    const depRate = y <= 5 ? depRateYears1to5 : depRateYears6to10;
    currentValue = currentValue * (1 - depRate / 100);
    // Debt service is zero once the loan term has elapsed.
    const yearDebtService = y <= acq.loanTermYears ? annualDebtService : 0;
    const yearCash = annualCashOperatingCost;
    const yearDep = currentValue / (1 - depRate / 100) * (depRate / 100); // depreciation on opening value
    cumulativeCost += yearCash + yearDebtService;
    cumulativeNetCost += yearCash + yearDebtService - netCharterOffset;
    yearlyProjection.push({
      year: y,
      aircraftValue: currentValue,
      annualCashCost: yearCash,
      annualDebtService: yearDebtService,
      annualDepreciation: yearDep,
      cumulativeCost,
      cumulativeNetCost,
    });
  }

  // projectedResaleValue uses the user-selected resale year (for the "Resale" tab display).
  const projectedResaleValue = yearlyProjection[depreciation.projectedResaleYears - 1]?.aircraftValue ?? currentValue;

  // ── Net cash ownership cost (Directive 010 formula) ──
  // Outstanding loan balance at year Y: remaining principal after Y years of payments.
  // For year 5: if loan term > 5, there is still a balance owed.
  function loanBalanceAtYear(y: number): number {
    if (loanAmount <= 0 || y >= acq.loanTermYears) return 0;
    if (acq.interestRatePct === 0) {
      return Math.max(0, loanAmount - (loanAmount / acq.loanTermYears) * y);
    }
    const r = acq.interestRatePct / 100 / 12;
    const n = acq.loanTermYears * 12;
    const paymentsCompleted = y * 12;
    return mp * (1 - Math.pow(1 + r, -(n - paymentsCompleted))) / r;
  }

  const fiveYearTotalCost = yearlyProjection[4].cumulativeCost;
  const tenYearTotalCost = yearlyProjection[9].cumulativeCost;

  // Five-year resale value (year-5 aircraft value — always consistent with the 5-year window).
  const fiveYearResaleValue = yearlyProjection[4].aircraftValue;

  // Net cash ownership cost = downPayment + cumulative operating+debt + outstanding loan balance − resale proceeds.
  // This is the total cash the owner is out of pocket after selling the aircraft.
  const fiveYearLoanBalance = loanBalanceAtYear(5);
  const tenYearLoanBalance = loanBalanceAtYear(10);
  const fiveYearNetCost = downPayment + fiveYearTotalCost + fiveYearLoanBalance - fiveYearResaleValue;
  const tenYearNetCost = downPayment + tenYearTotalCost + tenYearLoanBalance - yearlyProjection[9].aircraftValue;

  return {
    acquisition: acquisitionResult,
    crew: crewResult,
    insurance: insuranceResult,
    hangar: hangarResult,
    operating: operatingResult,
    annualFixedCosts,
    dryVariableHourlyCost: variableHourlyCostDry,
    wetVariableHourlyCost: variableHourlyCostWet,
    fullyAllocatedHourlyCost,
    // monthlyOwnershipCost = total monthly cash requirement: operating costs + debt service.
    // annualCashOperatingCost covers crew, insurance, hangar, and all operating expenses.
    // annualDebtService covers the full loan payment (principal + interest).
    monthlyOwnershipCost: (annualCashOperatingCost + annualDebtService) / 12,
    annualCashOperatingCost,
    annualDebtService,
    annualDepreciation,
    annualOpportunityCost,
    annualInterestExpense,
    annualEconomicCost,
    charterRevenue,
    charterOperatorShare,
    charterNetRevenue,
    charterIncrementalHourlyCosts,
    charterRepositioningHours,
    charterIncrementalFixedCosts,
    netCharterOffset,
    charterIncrementalCosts,
    depreciationSlowdownFactor: DEPRECIATION_SLOWDOWN_FACTOR,
    depreciationRatePct: depRateYears1to5,
    depreciationRatePctYears6to10: depRateYears6to10,
    fiveYearTotalCost,
    tenYearTotalCost,
    projectedResaleValue,
    fiveYearResaleValue,
    fiveYearLoanBalance,
    tenYearLoanBalance,
    fiveYearNetCost,
    tenYearNetCost,
    yearlyProjection,
  };
}

// ─── Default inputs factory ───────────────────────────────────────────────────

export function defaultInputsForProfile(profile: AircraftProfile, annualHours = 300): OwnershipInputs {
  const price = profile.preOwnedPriceUsd;
  return {
    aircraft: profile,
    acquisition: {
      purchasePriceUsd: price,
      acquisitionCommissionPct: 2.5,
      escrowFeesUsd: 15_000,
      prePurchaseInspectionUsd: 35_000,
      legalFeesUsd: 20_000,
      registrationCostsUsd: 8_000,
      salesTaxPct: 0,
      financingPct: 50,
      interestRatePct: 6.5,
      loanTermYears: 10,
      opportunityCostOfCapitalPct: 7,
    },
    crew: {
      captainSalaryUsd: profile.category === 'ultra-long-range-jet' ? 220_000 : profile.category === 'large-cabin-jet' ? 195_000 : 165_000,
      firstOfficerSalaryUsd: profile.category === 'ultra-long-range-jet' ? 145_000 : profile.category === 'large-cabin-jet' ? 125_000 : 105_000,
      additionalPilots: profile.recommendedCrew > 2 ? profile.recommendedCrew - 2 : 0,
      additionalPilotSalaryUsd: 120_000,
      flightAttendants: profile.flightAttendantTypical ? 1 : 0,
      flightAttendantSalaryUsd: 85_000,
      contractCrewCostPerYear: 0,
      payrollTaxRatePct: 7.65,
      benefitsRatePct: 22,
      recurrentTrainingPerCrewUsd: 18_000,
      travelAccommodationPerYear: 35_000,
    },
    insurance: {
      hullInsuranceRatePct: profile.hullInsuranceRatePct,
      liabilityInsuranceUsd: profile.liabilityInsuranceUsd,
      charterCoverageUsd: 0,
      internationalCoverageUsd: 0,
      otherInsuranceUsd: 5_000,
    },
    hangar: {
      monthlyHangarCostUsd: profile.category === 'ultra-long-range-jet' ? 12_000 : profile.category === 'large-cabin-jet' ? 9_500 : 7_500,
      airportFeePerYear: 8_000,
      groundHandlingPerYear: 15_000,
    },
    operating: {
      annualFlightHours: annualHours,
      fuelBurnGph: profile.fuelBurnGph,
      jetAFuelPricePerGallon: 6.80,
      engineReservePerHour: profile.engineReservePerHour,
      apuReservePerHour: profile.apuReservePerHour,
      airframeReservePerHour: profile.airframeReservePerHour,
      scheduledInspectionPerYear: profile.scheduledInspectionPerYear,
      unscheduledMaintenanceReservePerYear: Math.round(profile.scheduledInspectionPerYear * 0.4),
      landingFeesPerHour: 85,
      handlingFeesPerHour: 120,
      cateringPerHour: 65,
      cleaningPerYear: 18_000,
      deicingPerYear: 8_000,
      connectivityPerYear: profile.connectivityPerYear,
      managementFeeUsd: profile.managementFeeUsd,
    },
    depreciation: {
      depreciationRatePct: profile.depreciationRatePct,
      projectedResaleYears: 5,
    },
    charterOffset: {
      charterHoursPerYear: 0,
      charterRatePerHour: profile.category === 'ultra-long-range-jet' ? 12_000 : profile.category === 'large-cabin-jet' ? 9_000 : 6_500,
      charterManagementFeePct: 20,
      repositioningHoursPct: 20,
      incrementalAnnualFixedCosts: 0,
    },
  };
}

// ─── Formatting helpers ───────────────────────────────────────────────────────

export function fmtUsd(n: number, compact = false): string {
  if (compact) {
    if (Math.abs(n) >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
    if (Math.abs(n) >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  }
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
}

export function fmtPct(n: number): string {
  return `${n.toFixed(2)}%`;
}

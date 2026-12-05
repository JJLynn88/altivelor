// ─── Charter Revenue Model ────────────────────────────────────────────────────
// All figures are illustrative estimates. Charter revenue is not guaranteed.
// Commercial operations must be conducted by appropriately authorized operators.

export interface CharterInputs {
  // Aircraft & base
  annualPersonalHours: number;
  annualBillableCharterHours: number;

  // Revenue
  averageCharterRatePerHour: number; // gross rate charged to customer

  // Operator fees
  charterOperatorRevSharePct: number; // % of gross revenue to operator
  aircraftManagementFeePerMonth: number; // fixed monthly management fee

  // Incremental operating costs (per charter hour)
  fuelCostPerHour: number;
  maintenanceReservePerHour: number; // incremental above personal-use reserve
  engineReservePerHour: number;
  additionalCrewCostPerHour: number; // contract crew for charter flights

  // Annual incremental costs
  repositioningFlightHoursPerYear: number; // unbilled ferry/repositioning
  repositioningFuelCostPerHour: number;
  commercialInsurancePremiumPerYear: number; // incremental over personal insurance
  charterOnboardingCostPerYear: number; // marketing, listing fees, compliance
  incrementalMaintenancePerYear: number; // additional wear from charter utilization
  incrementalDepreciationPerYear: number; // accelerated depreciation from charter use

  // Existing ownership cost (from ownership model or manual entry)
  annualOwnershipCostWithoutCharter: number;
}

export interface CharterScenario {
  label: string;
  description: string;
  annualBillableCharterHours: number;
  averageCharterRatePerHour: number;
  charterOperatorRevSharePct: number;
}

export interface CharterResults {
  // Revenue
  grossCharterRevenue: number;
  operatorRevShare: number;
  netRevenueToOwner: number;

  // Costs
  managementFees: number;
  fuelCosts: number;
  maintenanceReserveCosts: number;
  engineReserveCosts: number;
  additionalCrewCosts: number;
  repositioningCosts: number;
  commercialInsurance: number;
  charterOnboarding: number;
  incrementalMaintenance: number;
  incrementalDepreciation: number;
  totalIncrementalCosts: number;

  // Net
  netCharterContribution: number; // positive = revenue exceeds incremental costs
  remainingOwnershipCost: number; // annual ownership cost after charter offset
  effectiveOwnershipCostReduction: number; // % reduction in ownership cost

  // Hourly
  grossRevenuePerHour: number;
  netContributionPerHour: number;
  breakEvenCharterHours: number;

  // Totals
  totalHoursFlown: number; // personal + charter + repositioning
}

export interface YearlyCharterProjection {
  year: number;
  charterHours: number;
  grossRevenue: number;
  netContribution: number;
  remainingOwnershipCost: number;
  cumulativeNetContribution: number;
}

export function calculateCharter(inputs: CharterInputs): CharterResults {
  const {
    annualBillableCharterHours,
    averageCharterRatePerHour,
    charterOperatorRevSharePct,
    aircraftManagementFeePerMonth,
    fuelCostPerHour,
    maintenanceReservePerHour,
    engineReservePerHour,
    additionalCrewCostPerHour,
    repositioningFlightHoursPerYear,
    repositioningFuelCostPerHour,
    commercialInsurancePremiumPerYear,
    charterOnboardingCostPerYear,
    incrementalMaintenancePerYear,
    incrementalDepreciationPerYear,
    annualOwnershipCostWithoutCharter,
  } = inputs;

  // Revenue
  const grossCharterRevenue = annualBillableCharterHours * averageCharterRatePerHour;
  const operatorRevShare = grossCharterRevenue * (charterOperatorRevSharePct / 100);
  const netRevenueToOwner = grossCharterRevenue - operatorRevShare;

  // Per-hour incremental costs (on billable hours)
  const fuelCosts = annualBillableCharterHours * fuelCostPerHour;
  const maintenanceReserveCosts = annualBillableCharterHours * maintenanceReservePerHour;
  const engineReserveCosts = annualBillableCharterHours * engineReservePerHour;
  const additionalCrewCosts = annualBillableCharterHours * additionalCrewCostPerHour;

  // Repositioning costs
  const repositioningCosts = repositioningFlightHoursPerYear * repositioningFuelCostPerHour;

  // Fixed annual incremental costs
  const managementFees = aircraftManagementFeePerMonth * 12;

  const totalIncrementalCosts =
    managementFees +
    fuelCosts +
    maintenanceReserveCosts +
    engineReserveCosts +
    additionalCrewCosts +
    repositioningCosts +
    commercialInsurancePremiumPerYear +
    charterOnboardingCostPerYear +
    incrementalMaintenancePerYear +
    incrementalDepreciationPerYear;

  const netCharterContribution = netRevenueToOwner - totalIncrementalCosts;
  const remainingOwnershipCost = Math.max(0, annualOwnershipCostWithoutCharter - netCharterContribution);
  const effectiveOwnershipCostReduction =
    annualOwnershipCostWithoutCharter > 0
      ? (netCharterContribution / annualOwnershipCostWithoutCharter) * 100
      : 0;

  const grossRevenuePerHour = annualBillableCharterHours > 0 ? grossCharterRevenue / annualBillableCharterHours : 0;
  const netContributionPerHour = annualBillableCharterHours > 0 ? netCharterContribution / annualBillableCharterHours : 0;

  // Break-even: how many charter hours to cover all incremental fixed costs
  const fixedIncrementalCosts =
    managementFees +
    repositioningCosts +
    commercialInsurancePremiumPerYear +
    charterOnboardingCostPerYear +
    incrementalMaintenancePerYear +
    incrementalDepreciationPerYear;
  const netRevenuePerHour = averageCharterRatePerHour * (1 - charterOperatorRevSharePct / 100) -
    fuelCostPerHour - maintenanceReservePerHour - engineReservePerHour - additionalCrewCostPerHour;
  const breakEvenCharterHours = netRevenuePerHour > 0 ? fixedIncrementalCosts / netRevenuePerHour : 0;

  const totalHoursFlown = inputs.annualPersonalHours + annualBillableCharterHours + repositioningFlightHoursPerYear;

  return {
    grossCharterRevenue,
    operatorRevShare,
    netRevenueToOwner,
    managementFees,
    fuelCosts,
    maintenanceReserveCosts,
    engineReserveCosts,
    additionalCrewCosts,
    repositioningCosts,
    commercialInsurance: commercialInsurancePremiumPerYear,
    charterOnboarding: charterOnboardingCostPerYear,
    incrementalMaintenance: incrementalMaintenancePerYear,
    incrementalDepreciation: incrementalDepreciationPerYear,
    totalIncrementalCosts,
    netCharterContribution,
    remainingOwnershipCost,
    effectiveOwnershipCostReduction,
    grossRevenuePerHour,
    netContributionPerHour,
    breakEvenCharterHours,
    totalHoursFlown,
  };
}

// ─── Scenario presets ─────────────────────────────────────────────────────────

export function buildScenarios(baseInputs: CharterInputs): {
  conservative: CharterScenario;
  moderate: CharterScenario;
  aggressive: CharterScenario;
} {
  return {
    conservative: {
      label: 'Conservative',
      description: 'Lower utilization, selective bookings, premium positioning',
      annualBillableCharterHours: Math.round(baseInputs.annualBillableCharterHours * 0.6),
      averageCharterRatePerHour: baseInputs.averageCharterRatePerHour * 1.05,
      charterOperatorRevSharePct: baseInputs.charterOperatorRevSharePct,
    },
    moderate: {
      label: 'Moderate',
      description: 'Balanced utilization, market-rate pricing',
      annualBillableCharterHours: baseInputs.annualBillableCharterHours,
      averageCharterRatePerHour: baseInputs.averageCharterRatePerHour,
      charterOperatorRevSharePct: baseInputs.charterOperatorRevSharePct,
    },
    aggressive: {
      label: 'Aggressive',
      description: 'Maximum available utilization, competitive pricing',
      annualBillableCharterHours: Math.round(baseInputs.annualBillableCharterHours * 1.4),
      averageCharterRatePerHour: baseInputs.averageCharterRatePerHour * 0.92,
      charterOperatorRevSharePct: baseInputs.charterOperatorRevSharePct,
    },
  };
}

export function calculateScenarioResults(
  baseInputs: CharterInputs,
  scenario: CharterScenario
): CharterResults {
  return calculateCharter({
    ...baseInputs,
    annualBillableCharterHours: scenario.annualBillableCharterHours,
    averageCharterRatePerHour: scenario.averageCharterRatePerHour,
    charterOperatorRevSharePct: scenario.charterOperatorRevSharePct,
  });
}

export function buildYearlyProjection(
  inputs: CharterInputs,
  years = 5
): YearlyCharterProjection[] {
  const rows: YearlyCharterProjection[] = [];
  let cumulative = 0;
  for (let y = 1; y <= years; y++) {
    const r = calculateCharter(inputs);
    cumulative += r.netCharterContribution;
    rows.push({
      year: y,
      charterHours: inputs.annualBillableCharterHours,
      grossRevenue: r.grossCharterRevenue,
      netContribution: r.netCharterContribution,
      remainingOwnershipCost: r.remainingOwnershipCost,
      cumulativeNetContribution: cumulative,
    });
  }
  return rows;
}

// ─── Default inputs by aircraft category ─────────────────────────────────────

export interface AircraftCharterProfile {
  id: string;
  name: string;
  category: string;
  typicalCharterRatePerHour: number;
  fuelBurnGph: number;
  jetAPrice: number;
  typicalManagementFeePerMonth: number;
  typicalOperatorRevShare: number;
}

export const CHARTER_AIRCRAFT_PROFILES: AircraftCharterProfile[] = [
  { id: 'light', name: 'Light Jet (Citation CJ3+, Phenom 300)', category: 'light', typicalCharterRatePerHour: 3200, fuelBurnGph: 120, jetAPrice: 6.50, typicalManagementFeePerMonth: 8000, typicalOperatorRevShare: 20 },
  { id: 'midsize', name: 'Midsize Jet (Citation XLS+, Hawker 900XP)', category: 'midsize', typicalCharterRatePerHour: 4500, fuelBurnGph: 175, jetAPrice: 6.50, typicalManagementFeePerMonth: 10000, typicalOperatorRevShare: 20 },
  { id: 'super-midsize', name: 'Super Midsize (Citation Latitude, Challenger 350)', category: 'super-midsize', typicalCharterRatePerHour: 6000, fuelBurnGph: 225, jetAPrice: 6.50, typicalManagementFeePerMonth: 12500, typicalOperatorRevShare: 18 },
  { id: 'large', name: 'Large Cabin (Gulfstream G500, Falcon 7X)', category: 'large', typicalCharterRatePerHour: 9500, fuelBurnGph: 310, jetAPrice: 6.50, typicalManagementFeePerMonth: 16000, typicalOperatorRevShare: 18 },
  { id: 'ultra-long', name: 'Ultra Long Range (G700, Global 7500)', category: 'ultra-long', typicalCharterRatePerHour: 14000, fuelBurnGph: 380, jetAPrice: 6.50, typicalManagementFeePerMonth: 22000, typicalOperatorRevShare: 15 },
];

export function defaultCharterInputs(profile: AircraftCharterProfile, annualPersonalHours = 200): CharterInputs {
  const fuelPerHour = profile.fuelBurnGph * profile.jetAPrice;
  return {
    annualPersonalHours,
    annualBillableCharterHours: 150,
    averageCharterRatePerHour: profile.typicalCharterRatePerHour,
    charterOperatorRevSharePct: profile.typicalOperatorRevShare,
    aircraftManagementFeePerMonth: profile.typicalManagementFeePerMonth,
    fuelCostPerHour: fuelPerHour,
    maintenanceReservePerHour: 80,
    engineReservePerHour: 120,
    additionalCrewCostPerHour: 150,
    repositioningFlightHoursPerYear: 30,
    repositioningFuelCostPerHour: fuelPerHour,
    commercialInsurancePremiumPerYear: 18000,
    charterOnboardingCostPerYear: 8000,
    incrementalMaintenancePerYear: 15000,
    incrementalDepreciationPerYear: 20000,
    annualOwnershipCostWithoutCharter: 800000,
  };
}

// ─── Formatting ───────────────────────────────────────────────────────────────

export function fmtUsd(n: number, compact = false): string {
  if (compact) {
    if (Math.abs(n) >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
    if (Math.abs(n) >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  }
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
}

export function fmtPct(n: number, decimals = 1): string {
  return `${n >= 0 ? '+' : ''}${n.toFixed(decimals)}%`;
}

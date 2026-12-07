export const OWNERSHIP_FIELDS = [
  ['price', 'Aircraft purchase price', 'USD', 1e9],
  ['closing', 'Closing costs including taxes', 'USD', 1e8],
  ['financed', 'Share of purchase price financed', '%', 100],
  ['interest', 'Annual loan interest', '%', 50],
  ['term', 'Loan term', 'years', 30],
  ['hours', 'Personal flight hours', 'hours/year', 8760],
  ['crew', 'Crew salaries, benefits and training', 'USD/year', 1e8],
  ['hangar', 'Hangar rent', 'USD/month', 1e7],
  ['insurance', 'Insurance', 'USD/year', 1e8],
  ['management', 'Management, subscriptions and connectivity', 'USD/year', 1e8],
  ['fixedMaintenance', 'Fixed maintenance outside hourly programs', 'USD/year', 1e8],
  ['burn', 'Average fuel consumption', 'US gal/hour', 10000],
  ['fuel', 'Local fuel price', 'USD/US gal', 100],
  ['engine', 'Engine program or reserve', 'USD/hour', 1e6],
  ['apu', 'APU program or reserve', 'USD/hour', 1e6],
  ['airframe', 'Other hourly maintenance reserve', 'USD/hour', 1e6],
  ['trip', 'Landing, handling, catering and international fees', 'USD/hour', 1e6],
  ['depreciation', 'Annual residual-value decline', '%', 100],
  ['charterHours', 'Billable charter hours', 'hours/year', 8760],
  ['charterRate', 'Gross charter receipts', 'USD/hour', 1e6],
  ['commission', 'Charter management commission', '%', 100],
  ['reposition', 'Repositioning hours', 'hours/year', 8760],
  ['incremental', 'Additional charter-only costs', 'USD/year', 1e8],
] as const;

export type OwnershipField = typeof OWNERSHIP_FIELDS[number][0];
export type Confidence = 'assumption' | 'estimate' | 'documented';
export interface ScenarioInput {
  value: number;
  source: string;
  observedOn: string;
  geography: string;
  confidence: Confidence;
}

export type ScenarioInputs = Partial<Record<OwnershipField, ScenarioInput>>;
export interface OwnershipScenario {
  aircraftId: string;
  airport: string;
  inputs: ScenarioInputs;
}

export function isUsableInput(input: ScenarioInput | undefined, max: number) {
  return input && Number.isFinite(input.value) && input.value >= 0 && input.value <= max &&
    input.source.trim().length > 0 && /^\d{4}-\d{2}-\d{2}$/.test(input.observedOn) &&
    !Number.isNaN(Date.parse(input.observedOn)) &&
    new Date(input.observedOn).toISOString().slice(0, 10) === input.observedOn &&
    input.geography.trim().length > 0 &&
    ['assumption', 'estimate', 'documented'].includes(input.confidence);
}

export function calculateScenario(inputs: ScenarioInputs) {
  const financingOff = inputs.financed?.value === 0;
  const charterOff = inputs.charterHours?.value === 0;
  const missing = OWNERSHIP_FIELDS.filter(([key, , , limit]) => {
    if (financingOff && (key === 'interest' || key === 'term')) return false;
    if (charterOff && (key === 'charterRate' || key === 'commission' || key === 'reposition' || key === 'incremental')) return false;
    return !isUsableInput(inputs[key], limit);
  }).map(([, label]) => label);
  if (missing.length > 0) return { missing, results: null };
  const value = (key: OwnershipField) => inputs[key]?.value ?? 0;
  const months = financingOff ? 0 : value('term') * 12;
  if (!financingOff && (!Number.isInteger(months) || months < 1)) {
    return { missing: ['A financed scenario needs a loan term in whole months'], results: null };
  }
  const price = value('price');
  const closing = value('closing');
  const principal = price * value('financed') / 100;
  const cashAtClosing = price - principal + closing;
  const rate = financingOff ? 0 : value('interest') / 1200;
  const payment = months === 0 ? 0 : rate === 0 ? principal / months :
    principal * rate / -Math.expm1(-months * Math.log1p(rate));

  const fixed = value('crew') + value('hangar') * 12 + value('insurance') + value('management') + value('fixedMaintenance');
  const reserve = value('engine') + value('apu') + value('airframe');
  const fuelPerHour = value('fuel') * value('burn');
  const dry = reserve + value('trip');
  const wet = dry + fuelPerHour;
  const annualOperating = fixed + wet * value('hours');
  const charterHours = value('charterHours');
  const ferry = charterOff ? 0 : value('reposition');
  if (value('hours') + charterHours + ferry > 8760) return { missing: ['Total annual utilization exceeds the hours in a year'], results: null };
  const receipts = charterOff ? 0 : charterHours * value('charterRate');
  const commission = charterOff ? 0 : receipts * value('commission') / 100;
  const charterExpense = charterOff ? 0 : (charterHours + ferry) * wet + value('incremental');
  const charterNet = receipts - commission - charterExpense;

  let balance = principal;
  let paid = 0;
  let interestPaid = 0;
  let firstYearInterest = 0;
  let firstYearPayments = 0;
  const horizons = [1, 3, 5, 10].map((years, index, all) => {
    for (let month = (all[index - 1] ?? 0) * 12; month < Math.min(months, years * 12); month++) {
      const interest = balance * rate;
      const installment = month === months - 1 ? balance + interest : payment;
      balance = Math.max(0, balance - (installment - interest));
      paid += installment;
      interestPaid += interest;
    }
    if (years === 1) {
      firstYearInterest = interestPaid;
      firstYearPayments = paid;
    }
    const resale = price * (1 - value('depreciation') / 100) ** years;
    const operatingCash = years * annualOperating;
    const netCash = cashAtClosing + operatingCash + paid + balance - resale;
    return {
      years, resale, balance, paid, interestPaid, netCash,
      economicCost: closing + operatingCash + interestPaid + (price - resale),
      netCashAfterCharter: netCash - years * charterNet,
    };
  });

  return { missing: [], results: {
    price, closing, principal, cashAtClosing, payment, fixed, dry, wet, annualOperating,
    fuelPerHour, charterMaintenance: reserve * (charterHours + ferry),
    monthlyCash: (annualOperating + firstYearPayments) / 12,
    yearOneInterest: firstYearInterest,
    yearOnePrincipal: firstYearPayments - firstYearInterest,
    receipts, commission, charterExpense, charterNet,
    charterRepositioning: ferry * wet,
    monthlyCashAfterCharter: (annualOperating + firstYearPayments - charterNet) / 12,
    monthlyFuelSensitivity: fuelPerHour * value('hours') / 120,
    horizons,
  } };
}

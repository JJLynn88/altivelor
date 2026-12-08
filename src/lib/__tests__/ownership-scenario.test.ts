import { expect, it } from 'vitest';
import { calculateScenario, OWNERSHIP_FIELDS, type ScenarioInputs, type ScenarioInput } from '../ownership-scenario';

function input(value: number): ScenarioInput {
  return { value, source: 'Synthetic test assumption', observedOn: '2026-12-07', geography: 'KORD', confidence: 'assumption' };
}
const zeroed = Object.fromEntries(OWNERSHIP_FIELDS.map(([id]) => [id, input(0)])) as ScenarioInputs;

it('uses loan balance and resale proceeds once at each exit horizon', () => {
  const results = calculateScenario({ ...zeroed, price: input(1000000), closing: input(10000), financed: input(60),
    term: input(5), depreciation: input(10), hours: input(100), fuel: input(5), burn: input(100) }).results!;
  expect(results.cashAtClosing).toBe(410000);
  expect(results.payment).toBe(10000);
  expect(results.yearOnePrincipal).toBe(120000);
  expect(results.horizons.map(row => row.years)).toEqual([1, 3, 5, 10]);
  expect(results.horizons[0].balance).toBe(480000);
  expect(results.horizons[0].netCash).toBe(160000);
  expect(results.horizons[0].economicCost).toBe(160000);
  expect(results.horizons[2].balance).toBe(0);
});

it('keeps a charter loss and requires an attributable input for a complete result', () => {
  const scenario = { ...zeroed, charterHours: input(10), reposition: input(5), charterRate: input(200),
    commission: input(20), burn: input(100), fuel: input(5), trip: input(100) };
  const result = calculateScenario(scenario).results!;
  expect(result.charterNet).toBe(-7400);
  expect(result.horizons[0].netCashAfterCharter).toBe(7400);
  expect(calculateScenario({ ...scenario, fuel: undefined }).results).toBeNull();
  expect(calculateScenario({ ...scenario, fuel: { ...input(5), observedOn: '2026-02-30' } }).results).toBeNull();
});

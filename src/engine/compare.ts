import { AREAS } from '../data/areas';
import { calculate } from './calculate';
import { CATEGORY_LABEL, type Category, type Household, type Scenario, type ScenarioResult } from './types';

export interface Comparison {
  result: ScenarioResult;
  /** Positive = this option costs more per month than current. */
  deltaMonthly: number;
  rentSavings: number;
  /** Change in everything except rent (positive = hidden costs went up). */
  hiddenDelta: number;
  categoryDelta: Record<Category, number>;
  commuteHoursDelta: number;
  /** Recurring monthly cost, excluding amortized one-time costs. */
  recurringMonthly: number;
  /** Months until one-time moving costs are paid back; null if it never pays back. */
  breakEvenMonths: number | null;
  verdict: 'saves' | 'costs' | 'wash';
  headline: string;
  drivers: string[];
}

export const recurringMonthly = (r: ScenarioResult, hh: Household) =>
  r.monthly - r.oneTimeTotal / Math.max(1, hh.yearsStaying * 12);

const money = (n: number) => `$${Math.round(Math.abs(n)).toLocaleString('en-US')}`;

export function compare(current: ScenarioResult, alt: ScenarioResult, hh: Household): Comparison {
  const deltaMonthly = alt.monthly - current.monthly;
  const rentSavings = current.inputs.rent - alt.inputs.rent;
  const hiddenDelta = deltaMonthly + rentSavings;
  const categoryDelta = {} as Record<Category, number>;
  for (const c of Object.keys(CATEGORY_LABEL) as Category[]) categoryDelta[c] = alt.byCategory[c] - current.byCategory[c];

  const recurring = recurringMonthly(alt, hh);
  const recurringSavings = recurringMonthly(current, hh) - recurring;
  const breakEvenMonths = alt.oneTimeTotal === 0 ? (recurringSavings > 0 ? 0 : null) : recurringSavings > 0 ? alt.oneTimeTotal / recurringSavings : null;

  const verdict: Comparison['verdict'] = Math.abs(deltaMonthly) < 50 ? 'wash' : deltaMonthly < 0 ? 'saves' : 'costs';

  let headline: string;
  if (rentSavings > 0) {
    headline =
      hiddenDelta > 0
        ? `Rent is ${money(rentSavings)} cheaper, but other costs add ${money(hiddenDelta)} → net ${deltaMonthly < 0 ? 'savings' : 'extra cost'} of ${money(deltaMonthly)}/mo`
        : `Rent is ${money(rentSavings)} cheaper and other costs fall ${money(hiddenDelta)} too → you save ${money(deltaMonthly)}/mo`;
  } else {
    headline =
      deltaMonthly < 0
        ? `Rent is ${money(rentSavings)} higher, but other costs drop ${money(hiddenDelta)} → you still save ${money(deltaMonthly)}/mo`
        : `Rent is ${money(rentSavings)} higher and the total rises ${money(deltaMonthly)}/mo`;
  }

  const drivers = (Object.keys(categoryDelta) as Category[])
    .filter((c) => c !== 'housing' && Math.abs(categoryDelta[c]) >= 25)
    .sort((a, b) => Math.abs(categoryDelta[b]) - Math.abs(categoryDelta[a]))
    .map((c) => `${CATEGORY_LABEL[c]} ${categoryDelta[c] > 0 ? '+' : '−'}${money(categoryDelta[c])}/mo`);

  const commuteHoursDelta = alt.commuteHoursPerMonth - current.commuteHoursPerMonth;
  if (Math.abs(commuteHoursDelta) >= 2)
    drivers.push(`Commute ${commuteHoursDelta > 0 ? '+' : '−'}${Math.round(Math.abs(commuteHoursDelta))} hrs/mo`);

  return { result: alt, deltaMonthly, rentSavings, hiddenDelta, categoryDelta, commuteHoursDelta, recurringMonthly: recurring, breakEvenMonths, verdict, headline, drivers };
}

/** Cumulative cost at the end of each year (year 0 = upfront one-time costs). */
export function projection(r: ScenarioResult, hh: Household, years = 5): number[] {
  const rec = recurringMonthly(r, hh);
  return Array.from({ length: years + 1 }, (_, y) => r.oneTimeTotal + rec * 12 * y);
}

export interface Suggestion {
  areaId: string;
  result: ScenarioResult;
  deltaMonthly: number;
  commuteMinutes: number;
  crimeIndex: number;
}

/**
 * Rank every preset area by true monthly cost for this household, keeping only
 * options "similar" to the current one: commute and safety no worse than the limits.
 */
export function suggest(current: ScenarioResult, hh: Household, limits: { maxCommute: number; maxCrime: number }): Suggestion[] {
  return AREAS.filter((a) => a.id !== current.scenario.areaId)
    .map((a) => {
      const s: Scenario = { id: `sug-${a.id}`, label: a.name, areaId: a.id, isCurrent: false, overrides: {} };
      const result = calculate(s, hh);
      return { areaId: a.id, result, deltaMonthly: result.monthly - current.monthly, commuteMinutes: result.inputs.commuteMinutes, crimeIndex: result.inputs.crimeIndex };
    })
    .filter((s) => s.commuteMinutes <= limits.maxCommute && s.crimeIndex <= limits.maxCrime)
    .sort((a, b) => a.deltaMonthly - b.deltaMonthly);
}

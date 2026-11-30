import { useMemo } from 'react';
import { calculate } from '../engine/calculate';
import { compare } from '../engine/compare';
import type { AppState } from './state';

/** Results for every place, comparisons against today, and the cheapest option. Shared by the calculator and breakdown pages. */
export function useComparison(state: AppState) {
  const { household: hh, scenarios } = state;
  const results = useMemo(() => scenarios.map((s) => calculate(s, hh)), [scenarios, hh]);
  const current = results.find((r) => r.scenario.isCurrent)!;
  const comparisons = useMemo(() => results.filter((r) => !r.scenario.isCurrent).map((r) => compare(current, r, hh)), [results, current, hh]);
  const best = comparisons.length ? comparisons.reduce((a, b) => (b.deltaMonthly < a.deltaMonthly ? b : a)) : null;
  return { hh, results, current, comparisons, best };
}

import { CATEGORIES, type Category, type ScenarioResult } from '../engine/types';

/** Dollars per square in the cost skyline. */
export const SQUARE_DOLLARS = 50;

/**
 * Category of each square in a place's tower, in stack order. Uses the largest-remainder method
 * so the squares always add up to round(total / SQUARE_DOLLARS), and each category's squares sit together.
 */
export function squaresFor(r: ScenarioResult, per = SQUARE_DOLLARS): Category[] {
  const parts = CATEGORIES.map((c) => ({ c, exact: Math.max(0, r.byCategory[c]) / per }));
  const target = Math.round(parts.reduce((s, p) => s + p.exact, 0));
  const counts = parts.map((p) => Math.floor(p.exact));
  let left = target - counts.reduce((s, n) => s + n, 0);
  const order = parts.map((p, i) => ({ i, rem: p.exact - Math.floor(p.exact) })).sort((a, b) => b.rem - a.rem);
  for (let k = 0; left > 0 && k < order.length; k++, left--) counts[order[k].i]++;
  return parts.flatMap((p, i) => Array<Category>(counts[i]).fill(p.c));
}

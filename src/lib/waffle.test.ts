import { describe, expect, it } from 'vitest';
import { calculate } from '../engine/calculate';
import { DEFAULT_STATE } from './state';
import { squaresFor, SQUARE_DOLLARS } from './waffle';
import { CATEGORIES } from '../engine/types';

describe('cost skyline squares', () => {
  const hh = DEFAULT_STATE.household;
  for (const s of DEFAULT_STATE.scenarios) {
    it(`adds up for ${s.areaId}`, () => {
      const r = calculate(s, hh);
      const sq = squaresFor(r);
      const cash = CATEGORIES.reduce((t, c) => t + r.byCategory[c], 0);
      expect(sq.length).toBe(Math.round(cash / SQUARE_DOLLARS));
      // categories stay grouped, in stack order
      const firstIndex = (c: string) => sq.indexOf(c as never);
      const present = CATEGORIES.filter((c) => sq.includes(c));
      for (let i = 1; i < present.length; i++) expect(firstIndex(present[i])).toBeGreaterThan(sq.lastIndexOf(present[i - 1]));
    });
  }
});

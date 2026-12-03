import type { Comparison } from '../engine/compare';
import type { Category, Household, ScenarioResult } from '../engine/types';
import { usd } from './format';
import type { Profile } from './profile';

export interface Reason {
  key: Category | 'commute';
  /** Negative = better than the baseline. */
  delta: number;
  text: string;
}

function sentence(cat: Category, delta: number, current: ScenarioResult, alt: ScenarioResult, hh: Household): string {
  const amt = usd(delta);
  const less = delta < 0;
  switch (cat) {
    case 'housing':
      return `Rent and utilities are ${amt} ${less ? 'lower' : 'higher'}`;
    case 'taxes':
      if (less && current.inputs.tax === 'NYC' && alt.inputs.tax !== 'NYC') return `No NYC city income tax, ${amt} less`;
      if (!less && current.inputs.tax !== 'NYC' && alt.inputs.tax === 'NYC') return `NYC city income tax adds ${amt}`;
      return `Income tax is ${amt} ${less ? 'lower' : 'higher'}`;
    case 'transport':
      return `Getting around costs ${amt} ${less ? 'less' : 'more'}`;
    case 'living':
      return `Groceries and everyday costs are ${amt} ${less ? 'lower' : 'higher'}`;
    case 'safety':
      return `Safety-related costs are ${amt} ${less ? 'lower' : 'higher'}`;
    case 'oneTime':
      return hh.yearsStaying >= 1
        ? `Moving costs add ${amt}, spread over ${hh.yearsStaying} year${hh.yearsStaying > 1 ? 's' : ''}`
        : `Moving costs add ${amt} a month over your stay`;
  }
}

/** The few biggest reasons a place differs from the baseline, as plain sentences, plus the commute. */
export function reasonsFor(c: Comparison, current: ScenarioResult, hh: Household, max = 3): Reason[] {
  const cats = (Object.keys(c.categoryDelta) as Category[])
    .filter((k) => Math.abs(c.categoryDelta[k]) >= 15)
    .sort((a, b) => Math.abs(c.categoryDelta[b]) - Math.abs(c.categoryDelta[a]))
    .slice(0, max)
    .map((k) => ({ key: k, delta: c.categoryDelta[k], text: sentence(k, c.categoryDelta[k], current, c.result, hh) }) as Reason);
  const commute = hh.workHub === 'REMOTE' ? 0 : c.result.inputs.commuteMinutes - current.inputs.commuteMinutes;
  if (Math.abs(commute) >= 3) cats.push({ key: 'commute', delta: commute, text: `Commute is ${Math.abs(commute)} min ${commute < 0 ? 'shorter' : 'longer'} each way` });
  return cats;
}

/** How to refer to the comparison baseline: today's home, or a newcomer's starting point. */
export function baselineWords(profile?: Profile) {
  return profile?.mode === 'newcomer'
    ? { tag: 'Your starting point', phrase: 'your starting point', short: 'start' }
    : { tag: 'Where you live now', phrase: 'where you live now', short: 'now' };
}

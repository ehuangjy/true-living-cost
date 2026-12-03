import { describe, expect, it } from 'vitest';
import { AREAS } from '../data/areas';
import { lifestyleMatch } from '../data/lifestyle';
import { calculate } from '../engine/calculate';
import { compare } from '../engine/compare';
import { buildStateFromAnswers, currentScenarioFrom, goalChecks, householdFrom, insightsFor, pickAlternatives, profileFrom, type Answers } from './profile';

const base: Answers = {
  goals: ['save'],
  currentId: 'uws',
  bedrooms: '1br',
  rent: 4200,
  who: 'solo',
  hub: 'MID',
  days: 4,
  income: 120000,
  car: 'no',
  saveTarget: 500,
  years: 3,
};

describe('guided start → model inputs', () => {
  it('maps answers onto the household and current home', () => {
    const hh = householdFrom({ ...base, who: 'partner', hub: 'REMOTE' });
    expect(hh.filing).toBe('married');
    expect(hh.officeDaysPerWeek).toBe(0);
    const cur = currentScenarioFrom(base, householdFrom(base));
    expect(cur.overrides.rent).toBe(4200);
    expect(cur.unitSize).toBeUndefined();
  });

  it('"not sure" rent and skipped income fall back to estimates', () => {
    const a = { ...base, rent: null, income: null };
    expect(currentScenarioFrom(a, householdFrom(a)).overrides.rent).toBeUndefined();
    expect(householdFrom(a).income).toBe(100000);
    expect(profileFrom(a).incomeGiven).toBe(false);
  });

  it('"more space" compares bigger places while keeping today’s home at its real size', () => {
    const a: Answers = { ...base, goals: ['space'], wantBedrooms: '2br', rent: null };
    const state = buildStateFromAnswers(a);
    expect(state.household.unitSize).toBe('2br');
    const cur = state.scenarios[0];
    expect(cur.unitSize).toBe('1br');
    expect(calculate(cur, state.household).inputs.rent).toBe(4200); // UWS 1BR estimate, not 2BR
  });

  it('picks three places that save money when that is the goal', () => {
    const state = buildStateFromAnswers(base);
    expect(state.scenarios).toHaveLength(4);
    const cur = calculate(state.scenarios[0], state.household);
    for (const s of state.scenarios.slice(1)) expect(calculate(s, state.household).monthly).toBeLessThan(cur.monthly);
  });

  it('respects a stated commute limit and the shorter-commute goal', () => {
    // Flushing → Midtown is 45 min, so plenty of places are closer; the 30-min limit must hold too.
    const a: Answers = { ...base, currentId: 'flushing', rent: null, goals: ['commute'], maxCommute: 30 };
    const hh = householdFrom(a);
    const cur = calculate(currentScenarioFrom(a, hh), hh);
    const picks = pickAlternatives(cur, hh, profileFrom(a));
    expect(picks.length).toBeGreaterThan(0);
    for (const id of picks) {
      const r = calculate({ id, label: '', areaId: id, isCurrent: false, overrides: {} }, hh);
      expect(r.inputs.commuteMinutes).toBeLessThan(cur.inputs.commuteMinutes);
      expect(r.inputs.commuteMinutes).toBeLessThanOrEqual(30);
    }
  });

  it('gives up later goals before earlier ones, but never the commute limit', () => {
    // From Astoria only one place both saves money and is closer to Midtown. Saving was picked first,
    // so the other picks should still save money, within the 30-minute limit.
    const a: Answers = { ...base, currentId: 'astoria', rent: 2950, goals: ['save', 'commute'], maxCommute: 30 };
    const hh = householdFrom(a);
    const cur = calculate(currentScenarioFrom(a, hh), hh);
    const picks = pickAlternatives(cur, hh, profileFrom(a));
    const run = (id: string) => calculate({ id, label: '', areaId: id, isCurrent: false, overrides: {} }, hh);
    const saversInLimit = AREAS.filter((x) => x.id !== 'astoria')
      .map((x) => run(x.id))
      .filter((r) => r.monthly < cur.monthly && r.inputs.commuteMinutes <= 30);
    expect(picks).toHaveLength(3);
    const pickedSavers = picks.filter((id) => run(id).monthly < cur.monthly);
    expect(pickedSavers.length).toBe(Math.min(3, saversInLimit.length));
    for (const id of picks) expect(run(id).inputs.commuteMinutes).toBeLessThanOrEqual(30);
  });

  it('relaxes filters instead of returning nothing', () => {
    const a: Answers = { ...base, currentId: 'stgeorge', rent: null, goals: ['save', 'safety', 'commute'], maxCommute: 10 };
    const hh = householdFrom(a);
    const picks = pickAlternatives(calculate(currentScenarioFrom(a, hh), hh), hh, profileFrom(a));
    expect(picks).toHaveLength(3);
  });
});

describe('goal checks and insights', () => {
  const hh = householdFrom(base);
  const cur = calculate(currentScenarioFrom(base, hh), hh);

  it('judges a place against the savings target', () => {
    const jc = compare(cur, calculate({ id: 'jc', label: '', areaId: 'jc', isCurrent: false, overrides: {} }, hh), hh);
    const [check] = goalChecks(jc, cur, profileFrom(base), hh);
    expect(check.goal).toBe('save');
    expect(check.ok).toBe(-jc.deltaMonthly >= 500);
    expect(check.label).toContain('$500');
  });

  it('explains the current home in plain language', () => {
    const lines = insightsFor(cur, hh, profileFrom(base));
    expect(lines[0]).toMatch(/Rent takes about 42% of your income/);
    expect(lines.some((l) => l.includes('NYC city income tax'))).toBe(true);
  });
});

describe('newcomers and lifestyle', () => {
  const intern: Answers = {
    goals: ['save'],
    living: 'moving',
    reason: 'internship',
    bedrooms: 'room',
    reference: null,
    who: 'roommates',
    hub: 'FIDI',
    days: 5,
    income: 50000,
    car: 'no',
    likes: ['nightlife', 'dining'],
    nightsOut: 6,
    saveTarget: null,
    years: 0.25,
  };

  it('starts a newcomer with no neighborhood in mind from the one closest to work', () => {
    const state = buildStateFromAnswers(intern);
    const ref = state.scenarios[0];
    expect(ref.areaId).toBe('fidi'); // 8 min to FiDi, the shortest
    expect(state.household.newcomer).toBe(true);
    expect(state.household.unitSize).toBe('room');
    expect(state.profile?.mode).toBe('newcomer');
  });

  it('a summer stay has no income tax and the same small moving cost everywhere', () => {
    const state = buildStateFromAnswers(intern);
    for (const s of state.scenarios) {
      const r = calculate(s, state.household);
      expect(r.byCategory.taxes).toBe(0);
      expect(r.oneTimeTotal).toBe(400);
    }
  });

  it('favors places that match what they want nearby', () => {
    const state = buildStateFromAnswers({ ...intern, goals: ['explore'] });
    const picks = state.scenarios.slice(1).map((s) => s.areaId);
    for (const id of picks) expect(lifestyleMatch(id, ['nightlife', 'dining'])).toBeGreaterThanOrEqual(3.5);
  });

  it('uses the neighborhood a newcomer named as the starting point', () => {
    const state = buildStateFromAnswers({ ...intern, reference: 'astoria' });
    expect(state.scenarios[0].areaId).toBe('astoria');
    expect(state.scenarios.slice(1).map((s) => s.areaId)).not.toContain('astoria');
  });
});

/**
 * Goals and current situation collected by the guided start, and how they shape the model:
 * which places get compared, which badges each place earns, and what we say about today.
 */
import { AREAS, AREA_BY_ID, UNIT_LABEL, UNIT_MULTIPLIER, type UnitSize } from '../data/areas';
import { HUB_INDEX } from '../data/areas';
import type { HubId } from '../data/hubs';
import { lifestyleMatch, LIFESTYLE, type Like } from '../data/lifestyle';
import { calculate, isShortStay } from '../engine/calculate';
import type { Comparison } from '../engine/compare';
import type { Household, Scenario, ScenarioResult } from '../engine/types';
import { usd } from './format';
import { DEFAULT_HOUSEHOLD, type AppState } from './state';

export type Goal = 'save' | 'space' | 'commute' | 'safety' | 'explore';
export type Who = 'solo' | 'partner' | 'roommates' | 'family';
export type CarAnswer = 'yes' | 'no' | 'if-needed';
export type Living = 'here' | 'moving';
export type Reason = 'internship' | 'school' | 'job' | 'other';

export const REASON_LABEL: Record<Reason, string> = {
  internship: 'An internship or summer job',
  school: 'School',
  job: 'A new job',
  other: 'Something else',
};

export const GOAL_LABEL: Record<Goal, string> = {
  save: 'Spend less',
  space: 'More space',
  commute: 'Shorter commute',
  safety: 'Safer area',
  explore: 'Just exploring',
};

/** Everything the guided start asks. Undefined means not answered yet. */
export interface Answers {
  goals: Goal[];
  /** Already in the New York area, or moving here. */
  living?: Living;
  /** Why a newcomer is coming. */
  reason?: Reason;
  /** A neighborhood a newcomer already has in mind; null = not yet. */
  reference?: string | null;
  currentId?: string;
  bedrooms?: UnitSize;
  /** null = "not sure", use our estimate. */
  rent?: number | null;
  who?: Who;
  hub?: HubId;
  days?: number;
  /** null = prefer not to say. */
  income?: number | null;
  car?: CarAnswer;
  /** null = any amount. */
  saveTarget?: number | null;
  wantBedrooms?: UnitSize;
  /** null = no limit. */
  maxCommute?: number | null;
  years?: number;
  /** Places picked on the home page to include in the comparison. */
  consider?: string[];
  /** What they'd like nearby. */
  likes?: Like[];
  nightsOut?: number;
}

/** What we keep about the user's intentions after the guided start. */
export interface Profile {
  /** Resident: compare with today's home. Newcomer: compare with a starting point. */
  mode?: 'resident' | 'newcomer';
  reason?: Reason;
  likes?: Like[];
  goals: Goal[];
  who: Who;
  saveTarget: number | null;
  maxCommute: number | null;
  currentBedrooms: UnitSize;
  wantBedrooms: UnitSize;
  incomeGiven: boolean;
}

const EVERYDAY_BY_WHO: Record<Who, number> = { solo: 900, partner: 1500, roommates: 900, family: 2200 };
export const ASSUMED_INCOME = 100000;

export function householdFrom(a: Answers): Household {
  const who = a.who ?? 'solo';
  const remote = a.hub === 'REMOTE';
  const newcomer = a.living === 'moving';
  const size = !newcomer && a.goals.includes('space') && a.wantBedrooms ? a.wantBedrooms : a.bedrooms ?? (newcomer ? 'studio' : '1br');
  return {
    ...DEFAULT_HOUSEHOLD,
    income: a.income ?? ASSUMED_INCOME,
    filing: who === 'partner' || who === 'family' ? 'married' : 'single',
    workHub: a.hub ?? 'MID',
    officeDaysPerWeek: remote ? 0 : a.days ?? 3,
    unitSize: size,
    hasCar: a.car === 'yes',
    driveToWork: false,
    everydaySpend: EVERYDAY_BY_WHO[who],
    yearsStaying: a.years ?? (newcomer ? 1 : 3),
    newcomer,
    nightsOutPerMonth: a.nightsOut ?? 0,
  };
}

export function profileFrom(a: Answers): Profile {
  const current = a.bedrooms ?? (a.living === 'moving' ? 'studio' : '1br');
  return {
    mode: a.living === 'moving' ? 'newcomer' : 'resident',
    reason: a.reason,
    likes: a.likes ?? [],
    goals: a.goals.length ? a.goals : ['explore'],
    who: a.who ?? 'solo',
    saveTarget: a.goals.includes('save') ? a.saveTarget ?? null : null,
    maxCommute: a.maxCommute ?? null,
    currentBedrooms: current,
    wantBedrooms: a.living !== 'moving' && a.goals.includes('space') && a.wantBedrooms ? a.wantBedrooms : current,
    incomeGiven: a.income != null,
  };
}

/** For newcomers without a neighborhood in mind: the place with the shortest commute (or, working from home, the cheapest). */
export function closestToWork(hh: Household): string {
  const cost = (id: string) => calculate({ id, label: '', areaId: id, isCurrent: true, overrides: {} }, hh).monthly;
  if (hh.workHub === 'REMOTE') return AREAS.reduce((best, x) => (cost(x.id) < cost(best.id) ? x : best)).id;
  const i = HUB_INDEX[hh.workHub];
  return [...AREAS].sort((x, y) => x.minutes[i] - y.minutes[i] || cost(x.id) - cost(y.id))[0].id;
}

export function currentScenarioFrom(a: Answers, hh: Household): Scenario {
  if (a.living === 'moving') {
    return { id: 'cur', label: '', areaId: a.reference ?? closestToWork(hh), isCurrent: true, overrides: {} };
  }
  const size = a.bedrooms ?? hh.unitSize;
  return {
    id: 'cur',
    label: '',
    areaId: a.currentId ?? 'uws',
    isCurrent: true,
    unitSize: size !== hh.unitSize ? size : undefined,
    overrides: a.rent != null ? { rent: a.rent } : {},
  };
}

interface Candidate {
  id: string;
  delta: number;
  commute: number;
  crime: number;
}

/**
 * Up to `count` places that fit the user's goals. Filters apply in order of importance: the
 * stated commute limit, then each goal in the order the user picked it, then "similar to today".
 * When too few places pass, the least important filters are dropped until enough do.
 */
export function pickAlternatives(current: ScenarioResult, hh: Household, profile: Profile, count = 3): string[] {
  const remote = hh.workHub === 'REMOTE';
  const cur = current.inputs;
  const all: Candidate[] = AREAS.filter((a) => a.id !== current.scenario.areaId).map((a) => {
    const r = calculate({ id: a.id, label: '', areaId: a.id, isCurrent: false, overrides: {} }, hh);
    return { id: a.id, delta: r.monthly - current.monthly, commute: r.inputs.commuteMinutes, crime: r.inputs.crimeIndex };
  });
  const goalRule: Partial<Record<Goal, (c: Candidate) => boolean>> = {
    save: (c) => c.delta < 0,
    commute: (c) => remote || c.commute < cur.commuteMinutes,
    safety: (c) => c.crime <= cur.crimeIndex,
  };
  const rules: ((c: Candidate) => boolean)[] = [
    (c) => remote || profile.maxCommute == null || c.commute <= profile.maxCommute,
    ...profile.goals.flatMap((goal) => (goalRule[goal] ? [goalRule[goal]!] : [])),
    // What they'd like nearby: a soft preference, dropped before the goals if needed.
    (c) => !profile.likes?.length || lifestyleMatch(c.id, profile.likes) >= 3.5,
    (c) => remote || c.commute <= cur.commuteMinutes + 20,
    (c) => c.crime <= Math.max(cur.crimeIndex * 1.25, cur.crimeIndex + 20),
  ];
  const primary: Goal = profile.goals.find((x) => x !== 'explore') ?? 'explore';
  const key = (c: Candidate) => (primary === 'commute' ? c.commute * 100 + c.delta / 100 : primary === 'safety' ? c.crime * 100 + c.delta / 100 : c.delta);

  for (let n = rules.length; n >= 0; n--) {
    const pass = all.filter((c) => rules.slice(0, n).every((r) => r(c)));
    if (pass.length >= count || n === 0) return pass.sort((a, b) => key(a) - key(b)).slice(0, count).map((c) => c.id);
  }
  return [];
}

export function buildStateFromAnswers(a: Answers): AppState {
  const household = householdFrom(a);
  const profile = profileFrom(a);
  const current = currentScenarioFrom(a, household);
  const chosen = (a.consider ?? []).filter((id) => id !== current.areaId && AREA_BY_ID[id]);
  const picks = [...chosen, ...pickAlternatives(calculate(current, household), household, profile, 3).filter((id) => !chosen.includes(id))].slice(0, Math.max(3, chosen.length));
  return {
    household,
    profile,
    scenarios: [current, ...picks.map((areaId, i) => ({ id: `alt${i + 1}`, label: '', areaId, isCurrent: false, overrides: {} }))],
  };
}

export interface GoalCheck {
  goal: Goal;
  ok: boolean;
  label: string;
}

/** How one option does against each stated goal. */
export function goalChecks(c: Comparison, current: ScenarioResult, profile: Profile, hh: Household): GoalCheck[] {
  const out: GoalCheck[] = [];
  const alt = c.result.inputs;
  for (const goal of profile.goals) {
    if (goal === 'save') {
      const saved = -c.deltaMonthly;
      const target = profile.saveTarget;
      if (target != null) out.push({ goal, ok: saved >= target, label: saved >= target ? `Beats your ${usd(target)} savings goal` : `Short of your ${usd(target)} savings goal` });
      else out.push({ goal, ok: saved > 50, label: saved > 50 ? 'Saves money' : 'Doesn’t save money' });
    } else if (goal === 'commute' && hh.workHub !== 'REMOTE') {
      const diff = current.inputs.commuteMinutes - alt.commuteMinutes;
      const within = profile.maxCommute == null || alt.commuteMinutes <= profile.maxCommute;
      out.push({ goal, ok: diff > 0 && within, label: diff > 0 ? `${diff} min shorter commute` : diff === 0 ? 'Same commute' : `${-diff} min longer commute` });
    } else if (goal === 'safety') {
      const lower = alt.crimeIndex < current.inputs.crimeIndex;
      out.push({ goal, ok: lower, label: lower ? 'Lower crime than now' : 'Not safer than now' });
    } else if (goal === 'space' && profile.wantBedrooms !== profile.currentBedrooms) {
      out.push({ goal, ok: true, label: `${UNIT_LABEL[profile.wantBedrooms]}` });
    }
  }
  return out;
}

/** Plain-language observations about the user's current home, most useful first. */
export function insightsFor(r: ScenarioResult, hh: Household, profile?: Partial<Pick<Profile, 'incomeGiven' | 'mode'>>): string[] {
  const out: string[] = [];
  const inp = r.inputs;
  const area = AREA_BY_ID[r.scenario.areaId];
  const nc = profile?.mode === 'newcomer';
  const [you, takes, spend, pay] = nc ? ['you’d', 'would take', 'would spend', 'would pay'] : ['you', 'takes', 'spend', 'pay'];
  if (profile?.incomeGiven !== false && hh.income > 0) {
    const share = (inp.rent * 12) / hh.income;
    const pct = Math.round(share * 100);
    if (pct > 35) out.push(`Rent ${takes} about ${pct}% of your income. A common guideline is 30%.`);
    else if (pct > 30) out.push(`Rent ${takes} about ${pct}% of your income, a little above the common 30% guideline.`);
    else out.push(`Rent ${takes} about ${pct}% of your income, within the common 30% guideline.`);
  }
  if (isShortStay(hh)) out.push('For a stay this short, income tax doesn’t depend on where you live, so it’s left out.');
  const cityTax = r.items.find((i) => i.label === 'NYC resident income tax');
  if (cityTax) out.push(`${nc ? 'You’d' : 'You'} ${pay} about ${usd(cityTax.monthly)} a month in NYC city income tax. It doesn’t apply in New Jersey or Westchester.`);
  if (inp.tax === 'YONKERS') out.push('Yonkers adds a surcharge on top of your New York State income tax.');
  const nights = r.items.find((i) => i.label.startsWith('Nights out'));
  if (nights && (LIFESTYLE[area.id]?.lateNightHome ?? 0) > 10) out.push(`Nights out cost ${you} about ${usd(nights.monthly)} a month to get there and home late from ${area.name}.`);
  const carCost = r.items.filter((i) => ['Car payment', 'Car insurance', 'Gas, maintenance & registration', 'Home parking'].includes(i.label)).reduce((s, i) => s + i.monthly, 0);
  if (carCost > 0) out.push(`${nc ? 'A car would cost' : 'Your car costs'} about ${usd(carCost)} a month with insurance and parking.`);
  if (r.commuteHoursPerMonth >= 8) out.push(`${nc ? 'You’d' : 'You'} ${spend} about ${Math.round(r.commuteHoursPerMonth)} hours a month commuting.`);
  if (inp.priceIndex >= 106) out.push(`Everyday prices in ${area.name} run about ${inp.priceIndex - 100}% above the NYC average.`);
  return out.slice(0, 4);
}

/** Rent the model would assume for a place of this size, to show as a hint. */
export function typicalRent(areaId: string, size: UnitSize): number {
  return Math.round((AREA_BY_ID[areaId].rent1br * UNIT_MULTIPLIER[size]) / 5) * 5;
}

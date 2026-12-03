import type { Household, Scenario } from '../engine/types';
import type { Profile } from './profile';

export interface AppState {
  household: Household;
  scenarios: Scenario[];
  /** Goals and context from the guided start; absent when someone skips it. */
  profile?: Profile;
}

export const MAX_ALTERNATIVES = 4;
const STORAGE_KEY = 'truecost:v2';

export const DEFAULT_HOUSEHOLD: Household = {
  income: 120000,
  filing: 'single',
  workHub: 'MID',
  officeDaysPerWeek: 4,
  otherTripsPerWeek: 4,
  unitSize: '1br',
  hasCar: false,
  driveToWork: false,
  carPayment: 450,
  carRunning: 220,
  everydaySpend: 900,
  yearsStaying: 3,
  newcomer: false,
  nightsOutPerMonth: 0,
  valueOfTime: 30,
  countTimeAsMoney: false,
};

let counter = 0;
export const newId = () => `s${Date.now().toString(36)}${(counter++).toString(36)}`;

export const DEFAULT_STATE: AppState = {
  household: DEFAULT_HOUSEHOLD,
  scenarios: [
    { id: 'cur', label: '', areaId: 'uws', isCurrent: true, overrides: { rent: 4200 } },
    { id: 'alt1', label: '', areaId: 'jc', isCurrent: false, overrides: {} },
    { id: 'alt2', label: '', areaId: 'hoboken', isCurrent: false, overrides: {} },
    { id: 'alt3', label: '', areaId: 'newark', isCurrent: false, overrides: {} },
  ],
};

export interface Example {
  id: string;
  title: string;
  blurb: string;
  state: AppState;
}

const sc = (id: string, areaId: string, isCurrent = false, overrides: Scenario['overrides'] = {}): Scenario => ({ id, label: '', areaId, isCurrent, overrides });

/** One-click demo setups that show off different "hidden cost" stories. */
export const EXAMPLES: Example[] = [
  {
    id: 'nj',
    title: 'Manhattan renter eyeing New Jersey',
    blurb: 'Single, $120k, Midtown office 4 days a week, paying $4,200 on the Upper West Side.',
    state: DEFAULT_STATE,
  },
  {
    id: 'suburbs',
    title: 'Brooklyn family weighing the suburbs',
    blurb: 'Couple, $190k, FiDi office, 2BR in Park Slope at $5,100. Suburbs mean a car.',
    state: {
      household: { ...DEFAULT_HOUSEHOLD, income: 190000, filing: 'married', workHub: 'FIDI', unitSize: '2br', everydaySpend: 1600, yearsStaying: 5, otherTripsPerWeek: 6 },
      scenarios: [sc('cur', 'pslope', true, { rent: 5100 }), sc('alt1', 'montclair'), sc('alt2', 'newro'), sc('alt3', 'bayridge')],
    },
  },
  {
    id: 'remote',
    title: 'Remote worker leaving the city',
    blurb: 'Single, $100k, fully remote, 1BR in Williamsburg. No commute, so taxes and rent decide it.',
    state: {
      household: { ...DEFAULT_HOUSEHOLD, income: 100000, workHub: 'REMOTE', otherTripsPerWeek: 6 },
      scenarios: [sc('cur', 'wburg', true), sc('alt1', 'jc'), sc('alt2', 'yonkers'), sc('alt3', 'astoria')],
    },
  },
];

function isValid(x: unknown): x is AppState {
  const s = x as AppState;
  return !!s && typeof s === 'object' && !!s.household && Array.isArray(s.scenarios) && s.scenarios.some((sc) => sc.isCurrent);
}

const encode = (s: AppState) => btoa(unescape(encodeURIComponent(JSON.stringify(s))));
const decode = (h: string): unknown => JSON.parse(decodeURIComponent(escape(atob(h))));

export function loadState(): AppState {
  try {
    const hash = window.location.hash.replace(/^#s=/, '');
    if (hash && window.location.hash.startsWith('#s=')) {
      const s = decode(hash);
      if (isValid(s)) return { household: { ...DEFAULT_HOUSEHOLD, ...s.household }, scenarios: s.scenarios, profile: s.profile };
    }
  } catch {
    /* ignore bad links */
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (isValid(s)) return { household: { ...DEFAULT_HOUSEHOLD, ...s.household }, scenarios: s.scenarios, profile: s.profile };
    }
  } catch {
    /* storage unavailable */
  }
  return DEFAULT_STATE;
}

export function saveState(s: AppState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    /* storage unavailable */
  }
}

export function shareUrl(s: AppState) {
  const url = new URL(window.location.href);
  url.hash = `s=${encode(s)}`;
  return url.toString();
}

import { AREA_BY_ID } from '../data/areas';
import type { HubId } from '../data/hubs';
import { calculate } from '../engine/calculate';
import { suggest } from '../engine/compare';
import type { Scenario } from '../engine/types';
import { DEFAULT_HOUSEHOLD, MAX_ALTERNATIVES, type AppState } from './state';

/**
 * Builds a calculator state from the opening page: where you live, where you work,
 * and optionally places you picked. Without picks, it fills in up to three nearby
 * options with a similar commute and safety level that cost less.
 */
export function buildStartState(currentId: string, workHub: HubId, picks: string[] = []): AppState {
  const household = { ...DEFAULT_HOUSEHOLD, workHub };
  const current: Scenario = { id: 'cur', label: '', areaId: currentId, isCurrent: true, overrides: {} };

  let alternatives = picks.filter((id) => id !== currentId && AREA_BY_ID[id]);
  if (alternatives.length < 3) {
    const cur = calculate(current, household);
    const remote = workHub === 'REMOTE';
    const ideas = suggest(cur, household, {
      maxCommute: remote ? Infinity : cur.inputs.commuteMinutes + 15,
      maxCrime: Math.max(cur.inputs.crimeIndex * 1.2, cur.inputs.crimeIndex + 15),
    })
      .map((s) => s.areaId)
      .filter((id) => !alternatives.includes(id));
    alternatives = [...alternatives, ...ideas].slice(0, 3);
  }

  return {
    household,
    scenarios: [
      current,
      ...alternatives.slice(0, MAX_ALTERNATIVES).map((areaId, i) => ({ id: `alt${i + 1}`, label: '', areaId, isCurrent: false, overrides: {} })),
    ],
  };
}

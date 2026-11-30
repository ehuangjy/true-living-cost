import { useCallback, useMemo, useState } from 'react';
import { AREAS, AREA_BY_ID, ASSUMPTIONS, type UnitSize } from '../data/areas';
import { calculate } from '../engine/calculate';
import { compare } from '../engine/compare';
import type { Scenario } from '../engine/types';
import { DataStatus } from '../components/DataStatus';
import { BreakdownChart } from '../components/BreakdownChart';
import { LineItemTable } from '../components/LineItemTable';
import { FilterBar } from '../components/calc/FilterBar';
import { PlaceCard } from '../components/calc/PlaceCard';
import { PlaceEditor } from '../components/calc/PlaceEditor';
import { SuggestionRow } from '../components/calc/SuggestionRow';
import { Drawer } from '../components/calc/Drawer';
import { MAX_ALTERNATIVES, newId, shareUrl, type AppState } from '../lib/state';
import { usd } from '../lib/format';
import { goalChecks, pickAlternatives, type Goal, type Profile } from '../lib/profile';

const SHORT_SIZE: Record<UnitSize, string> = { studio: 'studio', '1br': '1BR', '2br': '2BR', '3br': '3BR' };
const GOAL_PHRASE: Record<Goal, string> = {
  save: 'spend less',
  space: 'get more space',
  commute: 'shorten your commute',
  safety: 'live somewhere safer',
  explore: 'see your options',
};

function joinWords(xs: string[]) {
  return xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
}

interface Props {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  /** Open the guided start to collect goals and context. */
  onPersonalize: () => void;
}

export function Calculator({ state, setState, onPersonalize }: Props) {
  const [copied, setCopied] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showTable, setShowTable] = useState(false);
  const { household: hh, scenarios } = state;

  const results = useMemo(() => scenarios.map((s) => calculate(s, hh)), [scenarios, hh]);
  const current = results.find((r) => r.scenario.isCurrent)!;
  const comparisons = results.filter((r) => !r.scenario.isCurrent).map((r) => compare(current, r, hh));
  const canAdd = comparisons.length < MAX_ALTERNATIVES;
  const best = comparisons.length ? comparisons.reduce((a, b) => (b.deltaMonthly < a.deltaMonthly ? b : a)) : null;
  const bestId = best && best.verdict === 'saves' ? best.result.scenario.id : null;
  const curName = AREA_BY_ID[current.scenario.areaId].name;
  const profile = state.profile;
  const checksFor = (id: string) => {
    const c = comparisons.find((x) => x.result.scenario.id === id);
    return c && profile ? goalChecks(c, current, profile, hh) : undefined;
  };
  const fitting = profile ? comparisons.filter((c) => goalChecks(c, current, profile, hh).every((g) => g.ok)) : [];
  const sizesDiffer = scenarios.some((s) => s.unitSize && s.unitSize !== hh.unitSize);
  const sizeOf = (s: Scenario) => SHORT_SIZE[s.unitSize ?? hh.unitSize];
  const setProfile = (p: Profile) => setState((st) => ({ ...st, profile: p }));
  const suggestForGoals = () => {
    if (!profile) return;
    const picks = pickAlternatives(current, hh, profile);
    setState((st) => ({ ...st, scenarios: [st.scenarios.find((s) => s.isCurrent)!, ...picks.map((areaId) => ({ id: newId(), label: '', areaId, isCurrent: false, overrides: {} }))] }));
  };

  const updateScenario = (s: Scenario) => setState((st) => ({ ...st, scenarios: st.scenarios.map((x) => (x.id === s.id ? s : x)) }));
  const removeScenario = (id: string) => {
    setState((st) => ({ ...st, scenarios: st.scenarios.filter((x) => x.id !== id) }));
    setEditingId(null);
  };
  const addScenario = (areaId?: string, openEditor = false) => {
    if (!canAdd) return;
    const used = new Set(scenarios.map((s) => s.areaId));
    const pick = areaId ?? AREAS.find((a) => !used.has(a.id))?.id ?? AREAS[0].id;
    const id = newId();
    setState((st) => ({ ...st, scenarios: [...st.scenarios, { id, label: '', areaId: pick, isCurrent: false, overrides: {} }] }));
    if (openEditor) setEditingId(id);
  };
  const closeEditor = useCallback(() => setEditingId(null), []);

  const share = async () => {
    const url = shareUrl(state);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const editing = results.find((r) => r.scenario.id === editingId);

  return (
    <div className="calc">
      <div className="calc-hero">
        <div className="container calc-hero-inner">
          <div>
            <h1>Your comparison</h1>
            {profile && profile.goals.length > 0 && (
              <p className="calc-goals">
                You want to {joinWords(profile.goals.map((g) => GOAL_PHRASE[g] + (g === 'save' && profile.saveTarget ? ` (at least ${usd(profile.saveTarget)} a month)` : '')))}.{' '}
                {comparisons.length > 0 && (fitting.length ? `${fitting.length} of ${comparisons.length} places below ${fitting.length === 1 ? 'fits' : 'fit'} every goal.` : 'None of the places below fits every goal yet.')}
              </p>
            )}
            <p className="calc-summary">
              {best && best.verdict === 'saves' ? (
                <>
                  <strong>{AREA_BY_ID[best.result.scenario.areaId].name}</strong> could save you about <strong className="good">{usd(best.deltaMonthly)} a month</strong> (
                  {usd(best.deltaMonthly * 12)} a year) compared with {curName}, with every cost counted.
                </>
              ) : comparisons.length ? (
                <>None of these places costs less than {curName} once every cost is counted.</>
              ) : (
                <>Add a place to compare with {curName}.</>
              )}
            </p>
            {!profile && (
              <p className="personalize">
                These results use typical numbers, not yours.{' '}
                <button type="button" className="link-btn" onClick={onPersonalize}>
                  Answer a few questions
                </button>{' '}
                to tailor them to your situation and goals.
              </p>
            )}
          </div>
          <div className="calc-actions">
            <DataStatus />
            <button type="button" className="btn-outline" onClick={share}>
              {copied ? 'Link copied' : 'Share link'}
            </button>
          </div>
        </div>
      </div>

      <div className="filter-strip">
        <div className="container">
          <FilterBar hh={hh} current={current.scenario} onHousehold={(h) => setState((st) => ({ ...st, household: h }))} onCurrent={updateScenario} profile={profile} onProfile={setProfile} onSuggest={suggestForGoals} />
        </div>
      </div>

      <div className="container calc-main">
        <section aria-labelledby="places-title">
          <div className="places-head">
            <h2 id="places-title">
              Places you’re comparing <span>({results.length})</span>
            </h2>
            {canAdd && (
              <button type="button" className="btn-outline" onClick={() => addScenario(undefined, true)}>
                + Add a place
              </button>
            )}
          </div>
          <ul className="places">
            {results.map((r) => (
              <li key={r.scenario.id}>
                <PlaceCard
                  result={r}
                  hh={hh}
                  comparison={comparisons.find((c) => c.result.scenario.id === r.scenario.id)}
                  isBest={r.scenario.id === bestId}
                  checks={checksFor(r.scenario.id)}
                  sizeLabel={sizesDiffer ? sizeOf(r.scenario) : undefined}
                  onEdit={() => setEditingId(r.scenario.id)}
                  onRemove={r.scenario.isCurrent ? undefined : () => removeScenario(r.scenario.id)}
                />
              </li>
            ))}
            {canAdd && results.length % 4 !== 0 && (
              <li>
                <button type="button" className="add-place" onClick={() => addScenario(undefined, true)}>
                  <span className="add-icon" aria-hidden="true">+</span>
                  <strong>Add a place</strong>
                  <span>Compare up to {MAX_ALTERNATIVES} neighborhoods with where you live now.</span>
                </button>
              </li>
            )}
          </ul>
        </section>

        <section className="calc-section" aria-labelledby="money-title">
          <div className="calc-section-head">
            <div>
              <h2 id="money-title">Where the money goes each month</h2>
              <p className="section-sub">Hover over a bar for the details. Commute time is shown separately below.</p>
            </div>
            <button type="button" className="btn-outline" aria-expanded={showTable} onClick={() => setShowTable((v) => !v)}>
              {showTable ? 'Hide line items' : 'Show every line item'}
            </button>
          </div>
          <BreakdownChart results={results} />
          {showTable && <LineItemTable results={results} hh={hh} />}
        </section>

        <SuggestionRow current={current} hh={hh} profile={profile} comparedIds={scenarios.map((s) => s.areaId)} canAdd={canAdd} onAdd={(id) => addScenario(id)} />

        <section className="calc-section" aria-labelledby="how-calc-title">
          <h2 id="how-calc-title">How we calculate</h2>
          <p className="section-sub">These are planning estimates, not quotes. Check anything that matters with a real listing, fare table or insurance quote.</p>
          <div className="faq">
            {ASSUMPTIONS.map((a) => (
              <details key={a.topic}>
                <summary>{a.topic}</summary>
                <p>{a.detail}</p>
              </details>
            ))}
          </div>
        </section>
      </div>

      <Drawer
        open={!!editing}
        onClose={closeEditor}
        title={editing ? AREA_BY_ID[editing.scenario.areaId].name : ''}
        subtitle={editing?.scenario.isCurrent ? 'Where you live now' : 'Edit the numbers for this place'}
        footer={
          editing && (
            <>
              {!editing.scenario.isCurrent ? (
                <button type="button" className="link-btn danger" onClick={() => removeScenario(editing.scenario.id)}>
                  Remove from comparison
                </button>
              ) : (
                <span />
              )}
              <div className="drawer-total">
                <span>True cost</span>
                <strong>{usd(editing.monthly)}/mo</strong>
              </div>
              <button type="button" className="btn-primary" onClick={closeEditor}>
                Done
              </button>
            </>
          )
        }
      >
        {editing && <PlaceEditor scenario={editing.scenario} result={editing} hh={hh} onChange={updateScenario} />}
      </Drawer>
    </div>
  );
}

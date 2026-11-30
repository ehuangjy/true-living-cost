import { useEffect, useMemo, useState } from 'react';
import { AREAS, AREA_BY_ID, ASSUMPTIONS } from './data/areas';
import { calculate } from './engine/calculate';
import { compare } from './engine/compare';
import type { Scenario } from './engine/types';
import { HouseholdForm } from './components/HouseholdForm';
import { LiveSummary } from './components/LiveSummary';
import { DataStatus } from './components/DataStatus';
import { ScenarioCard } from './components/ScenarioCard';
import { Verdicts } from './components/Verdicts';
import { BreakdownChart } from './components/BreakdownChart';
import { LineItemTable } from './components/LineItemTable';
import { Suggestions } from './components/Suggestions';
import { EXAMPLES, MAX_ALTERNATIVES, loadState, newId, saveState, shareUrl, type AppState } from './lib/state';

export default function App() {
  const [state, setState] = useState<AppState>(loadState);
  const [copied, setCopied] = useState(false);
  const { household: hh, scenarios } = state;

  useEffect(() => saveState(state), [state]);

  const results = useMemo(() => scenarios.map((s) => calculate(s, hh)), [scenarios, hh]);
  const current = results.find((r) => r.scenario.isCurrent)!;
  const alternatives = results.filter((r) => !r.scenario.isCurrent);
  const comparisons = alternatives.map((r) => compare(current, r, hh));
  const canAdd = alternatives.length < MAX_ALTERNATIVES;

  const updateScenario = (s: Scenario) => setState((st) => ({ ...st, scenarios: st.scenarios.map((x) => (x.id === s.id ? s : x)) }));
  const removeScenario = (id: string) => setState((st) => ({ ...st, scenarios: st.scenarios.filter((x) => x.id !== id) }));
  const addScenario = (areaId?: string) => {
    if (!canAdd) return;
    const used = new Set(scenarios.map((s) => s.areaId));
    const pick = areaId ?? AREAS.find((a) => !used.has(a.id))?.id ?? AREAS[0].id;
    setState((st) => ({ ...st, scenarios: [...st.scenarios, { id: newId(), label: '', areaId: pick, isCurrent: false, overrides: {} }] }));
  };

  const share = async () => {
    const url = shareUrl(state);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy this link:', url);
    }
  };

  const best = comparisons.length ? comparisons.reduce((a, b) => (b.deltaMonthly < a.deltaMonthly ? b : a)) : null;
  const activeExample = EXAMPLES.find((e) => JSON.stringify(e.state) === JSON.stringify(state))?.id;

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo" aria-hidden="true">⌂</span>
          <div>
            <h1>True Living Cost</h1>
            <p>Does cheaper rent actually save you money? NYC · New Jersey · Westchester</p>
          </div>
        </div>
        <div className="hero-actions">
          <DataStatus />
          <button type="button" className="btn ghost" onClick={share}>{copied ? 'Link copied' : 'Share link'}</button>
        </div>
      </header>

      <nav className="examples" aria-label="Demo examples">
        <span className="examples-label">Try an example</span>
        {EXAMPLES.map((ex) => (
          <button key={ex.id} type="button" className={`example${activeExample === ex.id ? ' on' : ''}`} onClick={() => setState(ex.state)} title={ex.blurb}>
            <strong>{ex.title}</strong>
            <span>{ex.blurb}</span>
          </button>
        ))}
      </nav>

      <div className="layout">
        <aside className="sidebar">
          <LiveSummary current={current} comparisons={comparisons} />
          <HouseholdForm hh={hh} onChange={(h) => setState((st) => ({ ...st, household: h }))} />
        </aside>

        <main>
          <section className="panel" aria-labelledby="places-title">
            <div className="panel-head">
              <div>
                <h2 id="places-title">Places to compare</h2>
                <p className="panel-sub">Numbers start as neighborhood estimates. Type over any of them with a real listing or quote; edited fields turn blue.</p>
              </div>
              <button type="button" className="btn" onClick={() => addScenario()} disabled={!canAdd}>
                + Add a place
              </button>
            </div>
            <div className="scenarios">
              {scenarios.map((s, i) => (
                <ScenarioCard key={s.id} scenario={s} result={results[i]} hh={hh} onChange={updateScenario} onRemove={s.isCurrent ? undefined : () => removeScenario(s.id)} />
              ))}
            </div>
          </section>

          <section className="panel" aria-labelledby="results-title">
            <h2 id="results-title">The true difference</h2>
            {best && (
              <p className="summary">
                {best.deltaMonthly < -50 ? (
                  <>
                    Best option: <strong>{AREA_BY_ID[best.result.scenario.areaId].name}</strong>, about{' '}
                    <strong>${Math.round(-best.deltaMonthly).toLocaleString()}/mo</strong> less than now, all costs included.
                  </>
                ) : (
                  <>None of these options beats where you live now once every cost is counted.</>
                )}
              </p>
            )}
            <Verdicts comparisons={comparisons} hh={hh} />
            <BreakdownChart results={results} />
            <LineItemTable results={results} hh={hh} />
          </section>

          <Suggestions current={current} hh={hh} comparedIds={scenarios.map((s) => s.areaId)} canAdd={canAdd} onAdd={addScenario} />

          <section className="panel" aria-labelledby="assump-title">
            <h2 id="assump-title">How the numbers work</h2>
            <p className="panel-sub">These are planning estimates, not quotes. Check anything that matters with a real listing, fare table or insurance quote.</p>
            <dl className="assumptions">
              {ASSUMPTIONS.map((a) => (
                <div key={a.topic}>
                  <dt>{a.topic}</dt>
                  <dd>{a.detail}</dd>
                </div>
              ))}
            </dl>
          </section>
          <footer className="foot">Estimates only, not financial or tax advice. Your data stays in your browser.</footer>
        </main>
      </div>
    </div>
  );
}

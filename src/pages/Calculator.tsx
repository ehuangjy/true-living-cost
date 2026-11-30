import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { AREAS, AREA_BY_ID, ASSUMPTIONS, UNIT_LABEL, type UnitSize } from '../data/areas';
import { calculate } from '../engine/calculate';
import { compare } from '../engine/compare';
import type { Scenario } from '../engine/types';
import { DataStatus } from '../components/DataStatus';
import { FilterBar } from '../components/calc/FilterBar';
import { PlaceCard } from '../components/calc/PlaceCard';
import { PlaceEditor } from '../components/calc/PlaceEditor';
import { SuggestionRow } from '../components/calc/SuggestionRow';
import { Drawer } from '../components/calc/Drawer';
import { TopPick } from '../components/calc/TopPick';
import { DetailsTabs, type DetailTab } from '../components/calc/DetailsTabs';
import { IconChart, IconHome, IconInfo, IconSpark } from '../components/site/Icons';
import { MAX_ALTERNATIVES, newId, shareUrl, type AppState } from '../lib/state';
import { usd } from '../lib/format';
import { GOAL_LABEL, goalChecks, pickAlternatives, type Goal, type Profile } from '../lib/profile';

const SHORT_SIZE: Record<UnitSize, string> = { studio: 'studio', '1br': '1BR', '2br': '2BR', '3br': '3BR' };

function goalDetail(g: Goal, p: Profile): string {
  if (g === 'save' && p.saveTarget) return `at least ${usd(p.saveTarget)}/mo`;
  if (g === 'commute' && p.maxCommute) return `up to ${p.maxCommute} min`;
  if (g === 'space' && p.wantBedrooms !== p.currentBedrooms) return UNIT_LABEL[p.wantBedrooms].toLowerCase();
  return '';
}

function SectionHead({ icon, title, id, sub, action }: { icon: ReactNode; title: ReactNode; id: string; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="section-head-row">
      <span className="section-icon" aria-hidden="true">{icon}</span>
      <div className="section-head-text">
        <h2 id={id}>{title}</h2>
        {sub && <p className="section-sub">{sub}</p>}
      </div>
      {action}
    </div>
  );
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
  const [tab, setTab] = useState<DetailTab>('costs');
  const detailsRef = useRef<HTMLElement>(null);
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
  const showWhy = () => {
    setTab('changes');
    detailsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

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
  const n = comparisons.length;

  return (
    <div className="calc">
      <section className="calc-hero" aria-labelledby="calc-title">
        <div className="container calc-hero-inner">
          <div className="calc-hero-copy">
            <h1 id="calc-title">Your comparison</h1>
            <p className="calc-lede">
              {n ? (
                <>
                  <strong>{curName}</strong>, where you live now, against {n} place{n > 1 ? 's' : ''}.
                  {profile && profile.goals.length > 0 && <> {fitting.length ? `${fitting.length} ${fitting.length === 1 ? 'fits' : 'fit'} every goal.` : 'None fits every goal yet.'}</>}
                </>
              ) : (
                <>Add a place to compare with {curName}.</>
              )}
            </p>
            {profile && profile.goals.length > 0 && (
              <ul className="goal-pills" aria-label="Your goals">
                {profile.goals.map((g) => (
                  <li key={g}>
                    <strong>{GOAL_LABEL[g]}</strong>
                    {goalDetail(g, profile) && <span>{goalDetail(g, profile)}</span>}
                  </li>
                ))}
              </ul>
            )}
            {!profile && (
              <p className="personalize">
                These results use typical numbers, not yours.{' '}
                <button type="button" className="link-btn" onClick={onPersonalize}>
                  Answer a few questions
                </button>{' '}
                to tailor them.
              </p>
            )}
            <div className="calc-meta">
              <DataStatus />
              <button type="button" className="link-btn" onClick={share}>
                {copied ? 'Link copied' : 'Share this comparison'}
              </button>
            </div>
          </div>
          <TopPick best={best} current={current} checks={bestId ? checksFor(bestId) : undefined} personalized={!!profile} onWhy={showWhy} />
        </div>
      </section>

      <div className="filter-strip">
        <div className="container">
          <FilterBar hh={hh} current={current.scenario} onHousehold={(h) => setState((st) => ({ ...st, household: h }))} onCurrent={updateScenario} profile={profile} onProfile={setProfile} onSuggest={suggestForGoals} />
        </div>
      </div>

      <section className="band" aria-labelledby="places-title">
        <div className="container">
          <SectionHead
            icon={<IconHome size={20} />}
            id="places-title"
            title={<>Places you’re comparing <span className="count">{results.length}</span></>}
            action={
              canAdd && (
                <button type="button" className="btn-outline" onClick={() => addScenario(undefined, true)}>
                  + Add a place
                </button>
              )
            }
          />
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
        </div>
      </section>

      <section className="band band-tint" aria-labelledby="details-title" ref={detailsRef}>
        <div className="container">
          <SectionHead icon={<IconChart size={20} />} id="details-title" title="Compare the details" sub="Switch views to see where the money goes, what changes, your commute, and how fast a move pays off." />
          <DetailsTabs tab={tab} onTab={setTab} results={results} comparisons={comparisons} hh={hh} />
        </div>
      </section>

      <section className="band" aria-label="Suggestions">
        <div className="container">
          <SuggestionRow current={current} hh={hh} profile={profile} comparedIds={scenarios.map((s) => s.areaId)} canAdd={canAdd} onAdd={(id) => addScenario(id)} icon={<IconSpark size={20} />} />
        </div>
      </section>

      <section className="band band-tint" aria-labelledby="how-calc-title">
        <div className="container faq-layout">
          <SectionHead icon={<IconInfo size={20} />} id="how-calc-title" title="How we calculate" sub="These are planning estimates, not quotes. Check anything that matters with a real listing, fare table or insurance quote." />
          <div className="faq">
            {ASSUMPTIONS.map((a) => (
              <details key={a.topic}>
                <summary>{a.topic}</summary>
                <p>{a.detail}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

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

import { useEffect, useMemo, useRef, useState } from 'react';
import { AREAS, AREA_BY_ID, UNIT_LABEL, type UnitSize } from '../data/areas';
import { HUBS, type HubId } from '../data/hubs';
import { PHOTOS } from '../data/photos';
import { calculate } from '../engine/calculate';
import { compare } from '../engine/compare';
import { CATEGORIES, CATEGORY_LABEL } from '../engine/types';
import { usd } from '../lib/format';
import {
  buildStateFromAnswers,
  currentScenarioFrom,
  GOAL_LABEL,
  goalChecks,
  householdFrom,
  insightsFor,
  profileFrom,
  typicalRent,
  type Answers,
  type CarAnswer,
  type Goal,
  type Who,
} from '../lib/profile';
import type { AppState } from '../lib/state';
import { LogoMark } from '../components/site/Icons';

interface Props {
  initial: Answers;
  onFinish: (state: AppState) => void;
  onSkip: () => void;
}

type StepId = 'goals' | 'area' | 'bedrooms' | 'rent' | 'who' | 'hub' | 'days' | 'income' | 'car' | 'saveTarget' | 'wantBedrooms' | 'maxCommute' | 'years' | 'done';

const WHO_LABEL: Record<Who, string> = { solo: 'Just me', partner: 'Me and a partner', roommates: 'Roommates', family: 'Family with kids' };
const CAR_LABEL: Record<CarAnswer, string> = { yes: 'Yes', no: 'No', 'if-needed': 'Only if a place needs one' };
const INCOME_CHOICES: { label: string; value: number | null }[] = [
  { label: 'Under $60k', value: 50000 },
  { label: '$60k–$100k', value: 80000 },
  { label: '$100k–$150k', value: 125000 },
  { label: '$150k–$250k', value: 200000 },
  { label: 'Over $250k', value: 300000 },
  { label: 'Prefer not to say', value: null },
];
const SIZES = Object.keys(UNIT_LABEL) as UnitSize[];
const BIGGER: Record<UnitSize, UnitSize[]> = { studio: ['1br', '2br', '3br'], '1br': ['2br', '3br'], '2br': ['3br'], '3br': ['3br'] };

function stepsFor(a: Answers): StepId[] {
  const remote = a.hub === 'REMOTE';
  const steps: StepId[] = ['goals', 'area', 'bedrooms', 'rent', 'who', 'hub'];
  if (!remote) steps.push('days');
  steps.push('income', 'car');
  if (a.goals.includes('save')) steps.push('saveTarget');
  if (a.goals.includes('space') && a.bedrooms !== '3br') steps.push('wantBedrooms');
  if (a.goals.includes('commute') && !remote) steps.push('maxCommute');
  steps.push('years', 'done');
  return steps;
}

function question(id: StepId, a: Answers): { ask: string; help?: string } {
  const area = a.currentId ? AREA_BY_ID[a.currentId] : undefined;
  switch (id) {
    case 'goals':
      return { ask: 'Hi! I’ll help you work out what a move would really cost. What would you like a move to do for you?', help: 'Pick any that apply.' };
    case 'area':
      return { ask: 'Where do you live now?', help: 'We cover 22 neighborhoods. If yours isn’t listed, pick the closest one.' };
    case 'bedrooms':
      return { ask: `How big is your place in ${area?.name ?? 'your neighborhood'}?` };
    case 'rent':
      return {
        ask: 'What do you pay in rent each month?',
        help: `If you split it, enter your household’s total. Typical for a ${UNIT_LABEL[a.bedrooms ?? '1br'].toLowerCase()} there is about ${usd(typicalRent(a.currentId ?? 'uws', a.bedrooms ?? '1br'))}.`,
      };
    case 'who':
      return { ask: 'Who lives with you?' };
    case 'hub':
      return { ask: 'Where do you work?', help: 'This sets your commute and which state taxes your pay.' };
    case 'days':
      return { ask: 'How many days a week do you go in?' };
    case 'income':
      return { ask: 'Roughly what’s your household income before tax?', help: 'We only use this to estimate state and city income tax. It stays in your browser.' };
    case 'car':
      return { ask: 'Do you have a car?' };
    case 'saveTarget':
      return { ask: 'How much would you like to save each month?' };
    case 'wantBedrooms':
      return { ask: 'How many bedrooms would you like?' };
    case 'maxCommute':
      return { ask: 'What’s the longest commute you’d accept, one way?' };
    case 'years':
      return { ask: 'If you moved, how long would you stay?', help: 'Moving costs are spread over this time.' };
    case 'done':
      return { ask: 'Thanks, that’s everything. Here’s where you stand today, and three places that fit what you’re after.' };
  }
}

function answerText(id: StepId, a: Answers): string {
  switch (id) {
    case 'goals':
      return a.goals.map((g) => GOAL_LABEL[g]).join(', ');
    case 'area':
      return a.currentId ? AREA_BY_ID[a.currentId].name : '';
    case 'bedrooms':
      return UNIT_LABEL[a.bedrooms ?? '1br'];
    case 'rent':
      return a.rent == null ? 'I’m not sure' : `${usd(a.rent)} a month`;
    case 'who':
      return WHO_LABEL[a.who ?? 'solo'];
    case 'hub':
      return a.hub === 'REMOTE' ? 'I work from home' : HUBS[a.hub ?? 'MID'].name;
    case 'days':
      return `${a.days} day${a.days === 1 ? '' : 's'} a week`;
    case 'income':
      return INCOME_CHOICES.find((c) => c.value === (a.income ?? null))?.label ?? usd(a.income ?? 0);
    case 'car':
      return CAR_LABEL[a.car ?? 'no'];
    case 'saveTarget':
      return a.saveTarget == null ? 'Any amount helps' : `At least ${usd(a.saveTarget)} a month`;
    case 'wantBedrooms':
      return UNIT_LABEL[a.wantBedrooms ?? '2br'];
    case 'maxCommute':
      return a.maxCommute == null ? 'No limit' : `Up to ${a.maxCommute} minutes`;
    case 'years':
      return `${a.years} year${a.years === 1 ? '' : 's'}`;
    default:
      return '';
  }
}

export function GuidedStart({ initial, onFinish, onSkip }: Props) {
  const [a, setA] = useState<Answers>(initial);
  // Steps answered so far, in order. A neighborhood picked on the home page arrives preselected.
  const [done, setDone] = useState<StepId[]>([]);
  const [rentDraft, setRentDraft] = useState(initial.rent != null ? String(initial.rent) : '');
  const logEnd = useRef<HTMLDivElement>(null);
  const inputArea = useRef<HTMLDivElement>(null);

  const steps = stepsFor(a);
  const current: StepId = steps.find((s) => !done.includes(s)) ?? 'done';
  const stepNumber = Math.min(steps.indexOf(current) + 1, steps.length - 1);
  const totalSteps = steps.length - 1;

  useEffect(() => {
    logEnd.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    const first = inputArea.current?.querySelector<HTMLElement>('button:not([disabled]), input, select');
    first?.focus({ preventScroll: true });
  }, [current]);

  const answer = (id: StepId, patch: Partial<Answers>) => {
    setA((prev) => ({ ...prev, ...patch }));
    setDone((d) => [...d.filter((x) => x !== id), id]);
  };
  const back = () => setDone((d) => d.slice(0, -1));
  const revisit = (id: StepId) => setDone((d) => d.slice(0, d.indexOf(id)));

  const hh = householdFrom(a);
  const knowsEnough = !!a.currentId && done.includes('hub');
  const today = a.currentId ? calculate(currentScenarioFrom(a, hh), hh) : null;
  const result = useMemo(() => (current === 'done' ? buildStateFromAnswers(a) : null), [current, a]);

  const regions = Array.from(new Set(AREAS.map((x) => x.region)));
  const q = question(current, a);

  return (
    <div className="start">
      <div className="container start-grid">
        <section className="chat" aria-labelledby="chat-title">
          <header className="chat-head">
            <div>
              <h1 id="chat-title">Let’s get to know your situation</h1>
              <div className="progress" aria-label={`Question ${stepNumber} of ${totalSteps}`}>
                <span style={{ width: `${(Math.min(done.length, totalSteps) / totalSteps) * 100}%` }} />
              </div>
            </div>
            <button type="button" className="link-btn" onClick={onSkip}>
              Skip to the calculator
            </button>
          </header>

          <ol className="chat-log" aria-live="polite">
            {done
              .filter((id) => steps.includes(id))
              .map((id) => (
                <li key={id} className="turn">
                  <div className="bubble bot">
                    <span className="avatar"><LogoMark size={28} /></span>
                    <p>{question(id, a).ask}</p>
                  </div>
                  <div className="bubble me">
                    <p>{answerText(id, a)}</p>
                    <button type="button" className="change" onClick={() => revisit(id)} aria-label={`Change answer: ${answerText(id, a)}`}>
                      Change
                    </button>
                  </div>
                </li>
              ))}
            <li className="turn">
              <div className="bubble bot is-current">
                <span className="avatar"><LogoMark size={28} /></span>
                <div>
                  <p>{q.ask}</p>
                  {q.help && <small>{q.help}</small>}
                </div>
              </div>
            </li>
          </ol>
          <div ref={logEnd} className="log-end" />

          <div className="chat-input" ref={inputArea}>
            {current === 'goals' && (
              <>
                <div className="choices">
                  {(Object.keys(GOAL_LABEL) as Goal[]).map((g) => {
                    const on = a.goals.includes(g);
                    return (
                      <button
                        key={g}
                        type="button"
                        className={`choice${on ? ' on' : ''}`}
                        aria-pressed={on}
                        onClick={() => setA((p) => ({ ...p, goals: on ? p.goals.filter((x) => x !== g) : [...p.goals.filter((x) => g === 'explore' ? false : x !== 'explore'), g] }))}
                      >
                        {GOAL_LABEL[g]}
                      </button>
                    );
                  })}
                </div>
                <button type="button" className="btn-primary" disabled={a.goals.length === 0} onClick={() => answer('goals', {})}>
                  Continue
                </button>
              </>
            )}

            {current === 'area' && (
              <form
                className="inline-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  answer('area', { currentId: a.currentId ?? 'uws' });
                }}
              >
                <label className="sr-only" htmlFor="gs-area">Neighborhood</label>
                <select id="gs-area" value={a.currentId ?? ''} onChange={(e) => setA((p) => ({ ...p, currentId: e.target.value }))}>
                  <option value="" disabled>Choose your neighborhood</option>
                  {regions.map((r) => (
                    <optgroup key={r} label={r}>
                      {AREAS.filter((x) => x.region === r).map((x) => (
                        <option key={x.id} value={x.id}>{x.name}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                <button type="submit" className="btn-primary" disabled={!a.currentId}>
                  Continue
                </button>
              </form>
            )}

            {current === 'bedrooms' && (
              <div className="choices">
                {SIZES.map((s) => (
                  <button key={s} type="button" className={`choice${a.bedrooms === s ? ' on' : ''}`} onClick={() => answer('bedrooms', { bedrooms: s, wantBedrooms: BIGGER[s][0] })}>
                    {UNIT_LABEL[s]}
                  </button>
                ))}
              </div>
            )}

            {current === 'rent' && (
              <form
                className="inline-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  const n = Number(rentDraft.replace(/[^0-9.]/g, ''));
                  if (n > 0) answer('rent', { rent: Math.round(n) });
                }}
              >
                <div className="input-wrap money">
                  <span className="affix">$</span>
                  <input id="gs-rent" inputMode="numeric" placeholder={String(typicalRent(a.currentId ?? 'uws', a.bedrooms ?? '1br'))} value={rentDraft} onChange={(e) => setRentDraft(e.target.value)} aria-label="Monthly rent" />
                  <span className="affix">/mo</span>
                </div>
                <button type="submit" className="btn-primary" disabled={!(Number(rentDraft.replace(/[^0-9.]/g, '')) > 0)}>
                  Continue
                </button>
                <button type="button" className="choice" onClick={() => answer('rent', { rent: null })}>
                  I’m not sure
                </button>
              </form>
            )}

            {current === 'who' && (
              <div className="choices">
                {(Object.keys(WHO_LABEL) as Who[]).map((w) => (
                  <button key={w} type="button" className={`choice${a.who === w ? ' on' : ''}`} onClick={() => answer('who', { who: w })}>
                    {WHO_LABEL[w]}
                  </button>
                ))}
              </div>
            )}

            {current === 'hub' && (
              <div className="choices">
                {(Object.keys(HUBS) as HubId[]).map((h) => (
                  <button key={h} type="button" className={`choice${a.hub === h ? ' on' : ''}`} onClick={() => answer('hub', { hub: h, days: h === 'REMOTE' ? 0 : a.days })}>
                    {h === 'REMOTE' ? 'I work from home' : HUBS[h].name}
                  </button>
                ))}
              </div>
            )}

            {current === 'days' && (
              <div className="choices">
                {[1, 2, 3, 4, 5].map((d) => (
                  <button key={d} type="button" className={`choice${a.days === d ? ' on' : ''}`} onClick={() => answer('days', { days: d })}>
                    {d} day{d > 1 ? 's' : ''}
                  </button>
                ))}
              </div>
            )}

            {current === 'income' && (
              <div className="choices">
                {INCOME_CHOICES.map((c) => (
                  <button key={c.label} type="button" className={`choice${done.includes('income') && a.income === c.value ? ' on' : ''}`} onClick={() => answer('income', { income: c.value })}>
                    {c.label}
                  </button>
                ))}
              </div>
            )}

            {current === 'car' && (
              <div className="choices">
                {(Object.keys(CAR_LABEL) as CarAnswer[]).map((c) => (
                  <button key={c} type="button" className={`choice${a.car === c ? ' on' : ''}`} onClick={() => answer('car', { car: c })}>
                    {CAR_LABEL[c]}
                  </button>
                ))}
              </div>
            )}

            {current === 'saveTarget' && (
              <div className="choices">
                {[200, 500, 1000].map((v) => (
                  <button key={v} type="button" className={`choice${a.saveTarget === v ? ' on' : ''}`} onClick={() => answer('saveTarget', { saveTarget: v })}>
                    At least {usd(v)}
                  </button>
                ))}
                <button type="button" className="choice" onClick={() => answer('saveTarget', { saveTarget: null })}>
                  Any amount helps
                </button>
              </div>
            )}

            {current === 'wantBedrooms' && (
              <div className="choices">
                {BIGGER[a.bedrooms ?? '1br'].map((s) => (
                  <button key={s} type="button" className={`choice${a.wantBedrooms === s ? ' on' : ''}`} onClick={() => answer('wantBedrooms', { wantBedrooms: s })}>
                    {UNIT_LABEL[s]}
                  </button>
                ))}
              </div>
            )}

            {current === 'maxCommute' && (
              <div className="choices">
                {[20, 30, 45].map((m) => (
                  <button key={m} type="button" className={`choice${a.maxCommute === m ? ' on' : ''}`} onClick={() => answer('maxCommute', { maxCommute: m })}>
                    Up to {m} min
                  </button>
                ))}
                <button type="button" className="choice" onClick={() => answer('maxCommute', { maxCommute: null })}>
                  No limit, just shorter
                </button>
              </div>
            )}

            {current === 'years' && (
              <div className="choices">
                {[1, 2, 3, 5].map((y) => (
                  <button key={y} type="button" className={`choice${a.years === y ? ' on' : ''}`} onClick={() => answer('years', { years: y })}>
                    {y === 5 ? '5+ years' : `${y} year${y > 1 ? 's' : ''}`}
                  </button>
                ))}
              </div>
            )}

            {current === 'done' && result && (
              <div className="done-actions">
                <button type="button" className="btn-primary btn-lg" onClick={() => onFinish(result)}>
                  See my full comparison
                </button>
              </div>
            )}

            {done.length > 0 && (
              <button type="button" className="link-btn back" onClick={back}>
                Back
              </button>
            )}
          </div>
        </section>

        <aside className="picture" aria-labelledby="picture-title">
          <h2 id="picture-title">Your picture today</h2>
          {a.goals.length > 0 && done.includes('goals') && (
            <ul className="goal-chips" aria-label="Your goals">
              {a.goals.map((g) => (
                <li key={g}>{GOAL_LABEL[g]}</li>
              ))}
            </ul>
          )}

          {!a.currentId || !done.includes('area') ? (
            <div className="picture-empty">
              <div className="img-fallback" aria-hidden="true" />
              <p>As you answer, we’ll build a picture of what you spend today, including the costs that don’t show up in your rent.</p>
            </div>
          ) : (
            <>
              <div className="picture-home">
                {PHOTOS[a.currentId] ? <img src={PHOTOS[a.currentId].src} alt={PHOTOS[a.currentId].alt} /> : <div className="img-fallback" aria-hidden="true" />}
                <div>
                  <strong>{AREA_BY_ID[a.currentId].name}</strong>
                  <span>
                    {done.includes('bedrooms') ? UNIT_LABEL[a.bedrooms ?? '1br'] : AREA_BY_ID[a.currentId].region}
                    {done.includes('rent') ? ` · rent ${usd(today?.inputs.rent ?? 0)}${a.rent == null ? ' (estimate)' : ''}` : ''}
                  </span>
                </div>
              </div>

              {knowsEnough && today ? (
                <>
                  <div className="picture-total">
                    <span>True monthly cost today{current !== 'done' ? ', so far' : ''}</span>
                    <strong>{usd(today.monthly)}</strong>
                  </div>
                  {result && today && (
                    <div className="picture-picks">
                      <h3>Places that fit your goals</h3>
                      <ul>
                        {result.scenarios.slice(1).map((s) => {
                          const r = calculate(s, result.household);
                          const cur = calculate(result.scenarios[0], result.household);
                          const cmp = compare(cur, r, result.household);
                          const checks = goalChecks(cmp, cur, profileFrom(a), result.household).filter((c) => c.ok);
                          return (
                            <li key={s.id}>
                              {PHOTOS[s.areaId] ? <img src={PHOTOS[s.areaId].src} alt="" /> : <div className="img-fallback" aria-hidden="true" />}
                              <div>
                                <strong>{AREA_BY_ID[s.areaId].name}</strong>
                                <span className={cmp.deltaMonthly < 0 ? 'good' : 'bad'}>
                                  {cmp.deltaMonthly < 0 ? `Saves ${usd(cmp.deltaMonthly)}/mo` : `${usd(cmp.deltaMonthly)}/mo more`}
                                </span>
                                {checks.length > 0 && <small>✓ {checks.map((c) => c.label).join(' · ')}</small>}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                  <div className="mini-bar" aria-hidden="true">
                    {CATEGORIES.map((c, i) => (today.byCategory[c] > 0 ? <span key={c} style={{ flexGrow: today.byCategory[c], background: `var(--series-${i + 1})` }} /> : null))}
                  </div>
                  <ul className="mini-legend">
                    {CATEGORIES.filter((c) => today.byCategory[c] >= 1).map((c) => (
                      <li key={c}>
                        <i style={{ background: `var(--series-${CATEGORIES.indexOf(c) + 1})` }} />
                        <span>{CATEGORY_LABEL[c]}</span>
                        <b>{usd(today.byCategory[c])}</b>
                      </li>
                    ))}
                  </ul>
                  {done.includes('income') && (
                    <ul className="insights">
                      {insightsFor(today, hh, { incomeGiven: a.income != null }).map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  )}
                </>
              ) : (
                <p className="picture-note">A few more answers and we’ll show your true monthly cost.</p>
              )}
            </>
          )}

        </aside>
      </div>
    </div>
  );
}

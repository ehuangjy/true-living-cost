import { useMemo } from 'react';
import { AREAS, AREA_BY_ID, LIVE_INFO, UNIT_LABEL } from '../data/areas';
import { HUBS } from '../data/hubs';
import { PHOTOS } from '../data/photos';
import { LIFESTYLE, LIKE_LABEL, lifestyleMatch, type Like } from '../data/lifestyle';
import { calculate, isShortStay } from '../engine/calculate';
import { compare } from '../engine/compare';
import type { Scenario, ScenarioResult } from '../engine/types';
import { CostSkyline } from '../components/breakdown/CostSkyline';
import { CommuteClocks } from '../components/breakdown/CommuteClocks';
import { IconArrowRight, IconChart, IconHome, IconPin, IconShield, IconSpark, IconTrain } from '../components/site/Icons';
import { useComparison } from '../lib/useComparison';
import { baselineWords, reasonsFor } from '../lib/reasons';
import { MAX_ALTERNATIVES, type AppState } from '../lib/state';
import { usd } from '../lib/format';

interface Props {
  state: AppState;
  areaId: string;
  onBack: () => void;
  onAdd: (areaId: string) => void;
  onOpenPlace: (areaId: string) => void;
}

const TAX_TEXT = { NYC: 'NYC city income tax applies', NY: 'No city income tax', YONKERS: 'Yonkers tax surcharge applies', NJ: 'No NYC city income tax' } as const;

function crimeWords(i: number) {
  if (i <= 60) return 'Well below the NYC average';
  if (i <= 90) return 'Below the NYC average';
  if (i <= 115) return 'Around the NYC average';
  return 'Above the NYC average';
}

/** One neighborhood, priced for this user and compared with their baseline. */
export function Neighborhood({ state, areaId, onBack, onAdd, onOpenPlace }: Props) {
  const { hh, current } = useComparison(state);
  const scenarios = state.scenarios;
  const area = AREA_BY_ID[areaId];
  const photo = PHOTOS[areaId];
  const life = LIFESTYLE[areaId];
  const profile = state.profile;
  const words = baselineWords(profile);
  const likes: Like[] = useMemo(() => profile?.likes ?? [], [profile]);
  const isBaseline = current.scenario.areaId === areaId;
  const inComparison = scenarios.some((s) => s.areaId === areaId);
  const canAdd = scenarios.filter((s) => !s.isCurrent).length < MAX_ALTERNATIVES;

  // Use the user's own edits if this place is already in their comparison.
  const place: ScenarioResult = useMemo(() => {
    if (isBaseline) return current;
    const existing = scenarios.find((s) => s.areaId === areaId);
    const s: Scenario = existing ?? { id: `view-${areaId}`, label: '', areaId, isCurrent: false, overrides: {} };
    return calculate(s, hh);
  }, [isBaseline, current, scenarios, areaId, hh]);
  const cmp = isBaseline ? null : compare(current, place, hh);
  const reasons = cmp ? reasonsFor(cmp, current, hh, 3) : [];

  // Every neighborhood priced the same way, for the rankings.
  const field = useMemo(
    () =>
      AREAS.map((a) => {
        const r = a.id === current.scenario.areaId ? current : a.id === areaId ? place : calculate({ id: a.id, label: '', areaId: a.id, isCurrent: false, overrides: {} }, hh);
        return { id: a.id, name: a.name, monthly: r.monthly, commute: r.inputs.commuteMinutes, match: lifestyleMatch(a.id, likes) };
      }),
    [current, place, areaId, hh, likes],
  );
  const rankBy = (key: (x: (typeof field)[number]) => number) => [...field].sort((a, b) => key(a) - key(b)).findIndex((x) => x.id === areaId) + 1;
  const costRank = rankBy((x) => x.monthly);
  const commuteRank = rankBy((x) => x.commute);
  const likeRank = likes.length ? rankBy((x) => -x.match) : 0;
  const lo = Math.min(...field.map((f) => f.monthly));
  const hi = Math.max(...field.map((f) => f.monthly));
  const pos = (v: number) => ((v - lo) / (hi - lo || 1)) * 100;
  const remote = hh.workHub === 'REMOTE';
  const live = LIVE_INFO[areaId]?.rent1br;

  return (
    <div className="hood">
      <section className="hood-hero" aria-labelledby="hood-title">
        {photo ? <img className="hood-img" src={photo.src} alt={photo.alt} /> : <div className="hood-img img-fallback" aria-hidden="true" />}
        <div className="hood-shade" aria-hidden="true" />
        <div className="container hood-hero-inner">
          <button type="button" className="hood-back" onClick={onBack}>
            <IconArrowRight size={16} style={{ transform: 'rotate(180deg)' }} /> Back to your comparison
          </button>
          <span className="hood-region">{area.region}</span>
          <h1 id="hood-title">{area.name}</h1>
          {life && <p className="hood-blurb">{life.blurb}</p>}
          <ul className="hood-chips">
            <li>
              <IconHome size={16} /> {UNIT_LABEL[hh.unitSize]} ≈ {usd(place.inputs.rent)}/mo{live && !('rent' in place.scenario.overrides) ? ' · live' : ''}
            </li>
            {!remote && (
              <li>
                <IconTrain size={16} /> {place.inputs.commuteMinutes} min to {HUBS[hh.workHub].name}
              </li>
            )}
            <li>
              <IconShield size={16} /> {crimeWords(place.inputs.crimeIndex)}
            </li>
          </ul>
          <div className="hood-actions">
            {isBaseline ? (
              <span className="hood-tag">{words.tag}</span>
            ) : inComparison ? (
              <span className="hood-tag">✓ In your comparison</span>
            ) : (
              <button type="button" className="btn-light" disabled={!canAdd} onClick={() => onAdd(areaId)}>
                {canAdd ? '+ Add to my comparison' : 'Your comparison is full'}
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="band" aria-labelledby="hood-month">
        <div className="container hood-grid">
          <div className="hood-month">
            <div className="section-head-row">
              <span className="section-icon" aria-hidden="true"><IconChart size={20} /></span>
              <div className="section-head-text">
                <h2 id="hood-month">Your month here</h2>
                <p className="section-sub">
                  Priced for you{isShortStay(hh) ? ', for a short stay (no income tax difference)' : ''}
                  {isBaseline ? '.' : `, next to ${words.phrase} in ${AREA_BY_ID[current.scenario.areaId].name}.`}
                </p>
              </div>
            </div>
            <div className="hood-figure">
              <strong>{usd(place.monthly)}</strong>
              <span>/mo, all in</span>
              {cmp && cmp.verdict !== 'wash' && (
                <em className={`verdict-pill v-${cmp.verdict}`}>
                  {cmp.verdict === 'saves' ? `▼ ${usd(cmp.deltaMonthly)} less than ${words.short === 'now' ? 'now' : 'your start'}` : `▲ ${usd(cmp.deltaMonthly)} more than ${words.short === 'now' ? 'now' : 'your start'}`}
                </em>
              )}
            </div>
            <CostSkyline results={isBaseline ? [current] : [current, place]} comparisons={cmp ? [cmp] : []} />
          </div>
          {cmp && (
            <aside className="why">
              <h3>{cmp.deltaMonthly < 0 ? 'Why it costs less' : 'Why it costs more'}</h3>
              <ul>
                {reasons.map((r) => (
                  <li key={r.key} className={r.delta < 0 ? 'down' : 'up'}>
                    <span className="why-icon" aria-hidden="true">{r.delta < 0 ? '▼' : '▲'}</span>
                    <span>{r.text}</span>
                    <span />
                  </li>
                ))}
              </ul>
              {cmp.breakEvenMonths != null && cmp.verdict === 'saves' && (
                <p className="why-note">The move pays for itself in {cmp.breakEvenMonths < 1 ? 'under a month' : `${Math.ceil(cmp.breakEvenMonths)} months`}.</p>
              )}
            </aside>
          )}
        </div>
      </section>

      {!remote && (
        <section className="band band-tint" aria-labelledby="hood-move">
          <div className="container">
            <div className="section-head-row">
              <span className="section-icon" aria-hidden="true"><IconTrain size={20} /></span>
              <div className="section-head-text">
                <h2 id="hood-move">Getting around</h2>
                <p className="section-sub">Your one-way commute to {HUBS[hh.workHub].name}, as a slice of an hour.</p>
              </div>
            </div>
            <div className="hood-move">
              <CommuteClocks results={isBaseline ? [current] : [current, place]} />
              {life && (
                <dl className="hood-facts">
                  <div>
                    <dt>Getting home after midnight</dt>
                    <dd>
                      {life.lateNightHow}, about {usd(life.lateNightHome)}
                      {(hh.nightsOutPerMonth ?? 0) > 0 && <small> · {hh.nightsOutPerMonth} nights out ≈ {usd((place.items.find((i) => i.label.startsWith('Nights out'))?.monthly ?? 0))}/mo</small>}
                    </dd>
                  </div>
                  <div>
                    <dt>Transit to work</dt>
                    <dd>{usd(place.inputs.oneWayFare)} each way{place.inputs.passMonthly > 0 ? `, or a ${usd(place.inputs.passMonthly)} monthly pass` : ''}</dd>
                  </div>
                  <div>
                    <dt>Car</dt>
                    <dd>{area.carNeeded ? 'Most households here keep one' : 'Easy to live without one'}</dd>
                  </div>
                </dl>
              )}
            </div>
          </div>
        </section>
      )}

      {life && (
        <section className="band" aria-labelledby="hood-life">
          <div className="container">
            <div className="section-head-row">
              <span className="section-icon" aria-hidden="true"><IconSpark size={20} /></span>
              <div className="section-head-text">
                <h2 id="hood-life">Living here</h2>
                <p className="section-sub">Our neighborhood guide ratings are editorial, based on our own judgment rather than measured data.</p>
              </div>
            </div>
            <div className="hood-life">
              <ul className="meters" aria-label="Neighborhood ratings out of 5">
                {(Object.keys(LIKE_LABEL) as Like[]).map((k) => (
                  <li key={k} className={likes.includes(k) ? 'is-liked' : ''}>
                    <span className="meter-label">
                      {LIKE_LABEL[k]}
                      {likes.includes(k) && <small>You picked this</small>}
                    </span>
                    <span className="meter-dots" role="img" aria-label={`${life.ratings[k]} out of 5`}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <i key={n} className={n <= life.ratings[k] ? 'on' : ''} />
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="hood-scales">
                <div className="scale">
                  <span className="scale-label">Safety</span>
                  <div className="scale-track" role="img" aria-label={`Crime level ${place.inputs.crimeIndex}, NYC average 100`}>
                    <span className="scale-avg" style={{ left: '50%' }} />
                    <span className="scale-mark" style={{ left: `${Math.min(100, (place.inputs.crimeIndex / 200) * 100)}%` }} />
                  </div>
                  <div className="scale-ends">
                    <span>Lower crime</span>
                    <span>NYC average</span>
                    <span>Higher crime</span>
                  </div>
                  <p>{crimeWords(place.inputs.crimeIndex)}{LIVE_INFO[areaId]?.crimeIndex ? ', from NYPD reports this year.' : '.'}</p>
                </div>
                <div className="scale">
                  <span className="scale-label">Everyday prices</span>
                  <div className="scale-track" role="img" aria-label={`Price level ${place.inputs.priceIndex}, NYC average 100`}>
                    <span className="scale-avg" style={{ left: '50%' }} />
                    <span className="scale-mark" style={{ left: `${Math.min(100, Math.max(0, (place.inputs.priceIndex - 80) / 40) * 100)}%` }} />
                  </div>
                  <div className="scale-ends">
                    <span>Cheaper</span>
                    <span>NYC average</span>
                    <span>Pricier</span>
                  </div>
                  <p>
                    {place.inputs.priceIndex === 100 ? 'About the NYC average' : `About ${Math.abs(place.inputs.priceIndex - 100)}% ${place.inputs.priceIndex > 100 ? 'above' : 'below'} the NYC average`}. {TAX_TEXT[place.inputs.tax]}.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="band band-tint" aria-labelledby="hood-rank">
        <div className="container">
          <div className="section-head-row">
            <span className="section-icon" aria-hidden="true"><IconPin size={20} /></span>
            <div className="section-head-text">
              <h2 id="hood-rank">How it ranks for you</h2>
              <p className="section-sub">All {AREAS.length} neighborhoods we cover, priced for your situation. Click any dot to see that neighborhood.</p>
            </div>
          </div>
          <div className="ranks">
            <div className="rank">
              <strong>#{costRank}</strong>
              <span>cheapest of {AREAS.length}</span>
            </div>
            {!remote && (
              <div className="rank">
                <strong>#{commuteRank}</strong>
                <span>shortest commute</span>
              </div>
            )}
            {likeRank > 0 && (
              <div className="rank">
                <strong>#{likeRank}</strong>
                <span>for {likes.map((l) => LIKE_LABEL[l].toLowerCase()).join(' and ')}</span>
              </div>
            )}
          </div>
          <figure className="strip" aria-label="True monthly cost of every neighborhood">
            <div className="strip-track">
              {field
                .slice()
                .sort((a, b) => a.monthly - b.monthly)
                .map((f) => {
                  const cls = f.id === areaId ? 'is-this' : f.id === current.scenario.areaId ? 'is-base' : '';
                  return (
                    <button
                      key={f.id}
                      type="button"
                      className={`strip-dot ${cls}`}
                      style={{ left: `${pos(f.monthly)}%` }}
                      title={`${f.name}: ${usd(f.monthly)}/mo`}
                      aria-label={`${f.name}, ${usd(f.monthly)} a month`}
                      onClick={() => f.id !== areaId && onOpenPlace(f.id)}
                    />
                  );
                })}
              <span className="strip-label is-this" style={{ left: `${pos(place.monthly)}%` }}>
                {area.name}
                <b>{usd(place.monthly)}</b>
              </span>
              {!isBaseline && (
                <span className="strip-label is-base" style={{ left: `${pos(current.monthly)}%` }}>
                  {AREA_BY_ID[current.scenario.areaId].name} ({words.short})
                  <b>{usd(current.monthly)}</b>
                </span>
              )}
            </div>
            <div className="strip-axis">
              <span>{usd(lo)}/mo</span>
              <span>{usd(hi)}/mo</span>
            </div>
          </figure>
        </div>
      </section>

      <section className="cta-band" aria-label="Next steps">
        <div className="container cta-inner">
          <h2>{isBaseline ? `That’s ${area.name} for you.` : `Thinking about ${area.name}?`}</h2>
          <div className="hood-cta">
            {!isBaseline && !inComparison && canAdd && (
              <button type="button" className="btn-light btn-lg" onClick={() => onAdd(areaId)}>
                Add to my comparison
              </button>
            )}
            <button type="button" className="btn-light btn-lg ghost-light" onClick={onBack}>
              Back to your comparison <IconArrowRight size={18} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

import { useMemo, useState, type ReactNode } from 'react';
import { AREA_BY_ID } from '../../data/areas';
import { PHOTOS } from '../../data/photos';
import { suggest } from '../../engine/compare';
import type { Household, ScenarioResult } from '../../engine/types';
import { usd } from '../../lib/format';
import type { Profile } from '../../lib/profile';
import { IconShield, IconTrain } from '../site/Icons';

interface Props {
  current: ScenarioResult;
  hh: Household;
  profile?: Profile;
  comparedIds: string[];
  canAdd: boolean;
  onAdd: (areaId: string) => void;
  onOpen: (areaId: string) => void;
  icon?: ReactNode;
}

type Safety = 'safer' | 'similar' | 'any';

function safetyWord(i: number) {
  if (i <= 60) return 'Low crime';
  if (i <= 95) return 'Average crime';
  if (i <= 120) return 'Somewhat higher crime';
  return 'Higher crime';
}

/** "Places like yours that cost less": every preset area, filtered to a similar commute and safety level. */
export function SuggestionRow({ current, hh, profile, comparedIds, canAdd, onAdd, onOpen, icon }: Props) {
  const remote = hh.workHub === 'REMOTE';
  const curCommute = current.inputs.commuteMinutes;
  const curCrime = current.inputs.crimeIndex;
  // Start from the user's goals: a commute limit or shorter commute, and safer areas if asked for.
  const [extra, setExtra] = useState(() =>
    profile?.maxCommute != null ? Math.max(-10, Math.min(45, Math.round((profile.maxCommute - curCommute) / 5) * 5)) : profile?.goals.includes('commute') ? -5 : 15,
  );
  const [safety, setSafety] = useState<Safety>(profile?.goals.includes('safety') ? 'safer' : 'similar');

  const maxCrime = safety === 'safer' ? curCrime : safety === 'similar' ? Math.max(curCrime * 1.2, curCrime + 15) : Infinity;
  const maxCommute = remote ? Infinity : curCommute + extra;
  const list = useMemo(() => suggest(current, hh, { maxCommute, maxCrime }), [current, hh, maxCommute, maxCrime]);
  const savers = list.filter((s) => s.deltaMonthly < -50).slice(0, 4);

  return (
    <section className="calc-section" aria-labelledby="sug-title">
      <div className="calc-section-head">
        <div className="section-head-row">
          {icon && <span className="section-icon" aria-hidden="true">{icon}</span>}
          <div className="section-head-text">
            <h2 id="sug-title">Places like yours that cost less</h2>
            <p className="section-sub">Every neighborhood we cover, priced for you, with a similar commute and safety level.</p>
          </div>
        </div>
        <div className="sug-filters">
          {!remote && (
            <label className="range-field" htmlFor="sug-commute">
              <span>
                Commute up to <strong>{curCommute + extra} min</strong>
              </span>
              <input id="sug-commute" type="range" min={-10} max={45} step={5} value={extra} onChange={(e) => setExtra(Number(e.target.value))} />
            </label>
          )}
          <div className="seg-control" role="radiogroup" aria-label="Safety">
            {(['safer', 'similar', 'any'] as Safety[]).map((s) => (
              <button key={s} type="button" role="radio" aria-checked={safety === s} className={safety === s ? 'on' : ''} onClick={() => setSafety(s)}>
                {s === 'safer' ? 'As safe or safer' : s === 'similar' ? 'Similar safety' : 'Any safety'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {savers.length === 0 ? (
        <p className="empty">Nothing we cover saves more than $50 a month within these limits. Try allowing a longer commute.</p>
      ) : (
        <ul className="sug-cards">
          {savers.map((s) => {
            const area = AREA_BY_ID[s.areaId];
            const photo = PHOTOS[s.areaId];
            const added = comparedIds.includes(s.areaId);
            return (
              <li key={s.areaId} className="sug-card">
                <div className="sug-media">
                  <button type="button" className="place-open" onClick={() => onOpen(s.areaId)} aria-label={`See ${area.name}`}>
                    {photo ? <img src={photo.src} alt={photo.alt} loading="lazy" decoding="async" /> : <div className="img-fallback" aria-hidden="true" />}
                  </button>
                  <span className="place-tag">{area.region}</span>
                </div>
                <div className="sug-body">
                  <h3>
                    <button type="button" className="place-name" onClick={() => onOpen(s.areaId)}>
                      {area.name}
                    </button>
                  </h3>
                  <p className="verdict-pill v-saves">
                    <span aria-hidden="true">▼</span>Saves {usd(s.deltaMonthly)}/mo
                  </p>
                  <p className="sug-meta">
                    {!remote && (
                      <span>
                        <IconTrain size={15} /> {s.commuteMinutes} min
                      </span>
                    )}
                    <span>
                      <IconShield size={15} /> {safetyWord(s.crimeIndex)}
                    </span>
                  </p>
                  <button type="button" className="btn-outline" disabled={added || !canAdd} onClick={() => onAdd(s.areaId)}>
                    {added ? 'In your comparison' : canAdd ? 'Add to comparison' : 'Comparison is full'}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

import { useMemo, useState } from 'react';
import { AREA_BY_ID } from '../data/areas';
import { suggest } from '../engine/compare';
import type { Household, ScenarioResult } from '../engine/types';
import { usd } from '../lib/format';

interface Props {
  current: ScenarioResult;
  hh: Household;
  comparedIds: string[];
  canAdd: boolean;
  onAdd: (areaId: string) => void;
}

type Safety = 'safer' | 'similar' | 'any';

export function Suggestions({ current, hh, comparedIds, canAdd, onAdd }: Props) {
  const remote = hh.workHub === 'REMOTE';
  const curCommute = current.inputs.commuteMinutes;
  const [extraMinutes, setExtraMinutes] = useState(15);
  const [safety, setSafety] = useState<Safety>('similar');

  const curCrime = current.inputs.crimeIndex;
  const maxCrime = safety === 'safer' ? curCrime : safety === 'similar' ? Math.max(curCrime * 1.2, curCrime + 15) : Infinity;
  const maxCommute = remote ? Infinity : curCommute + extraMinutes;

  const list = useMemo(() => suggest(current, hh, { maxCommute, maxCrime }), [current, hh, maxCommute, maxCrime]);
  const savers = list.filter((s) => s.deltaMonthly < -50).slice(0, 6);

  return (
    <section className="panel" aria-labelledby="sug-title">
      <h2 id="sug-title">Places like yours that actually save money</h2>
      <p className="panel-sub">
        Every preset area, priced for your household with default estimates, filtered to a commute and safety level close to what you have now.
      </p>
      <div className="filters">
        {!remote && (
          <label className="field">
            <span>Commute: up to {curCommute + extraMinutes} min one way ({extraMinutes >= 0 ? '+' : ''}{extraMinutes} vs now)</span>
            <input type="range" min={-10} max={45} step={5} value={extraMinutes} onChange={(e) => setExtraMinutes(Number(e.target.value))} />
          </label>
        )}
        <div className="field">
          <span id="safety-label">Safety</span>
          <div className="seg-control" role="radiogroup" aria-labelledby="safety-label">
            {(['safer', 'similar', 'any'] as Safety[]).map((s) => (
              <button key={s} type="button" role="radio" aria-checked={safety === s} className={safety === s ? 'on' : ''} onClick={() => setSafety(s)}>
                {s === 'safer' ? 'As safe or safer' : s === 'similar' ? 'Similar' : 'Any'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {savers.length === 0 ? (
        <p className="empty">No preset area saves more than $50/mo within these limits. Try allowing a longer commute or a different safety setting.</p>
      ) : (
        <ol className="suggestions">
          {savers.map((s) => {
            const area = AREA_BY_ID[s.areaId];
            const already = comparedIds.includes(s.areaId);
            return (
              <li key={s.areaId}>
                <div className="sug-main">
                  <strong>{area.name}</strong>
                  <span className="muted">{area.region}</span>
                </div>
                <div className="sug-save">
                  <span className="saves">▼ {usd(s.deltaMonthly)}/mo</span>
                  <span className="muted">{usd(s.deltaMonthly * 12)}/yr</span>
                </div>
                <div className="sug-meta muted">
                  {!remote && <span>{s.commuteMinutes} min commute</span>}
                  <span>crime {s.crimeIndex}</span>
                  <span>rent {usd(s.result.inputs.rent)}</span>
                </div>
                <button type="button" className="btn small" disabled={already || !canAdd} onClick={() => onAdd(s.areaId)}>
                  {already ? 'Comparing' : 'Compare'}
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

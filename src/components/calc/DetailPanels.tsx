import { AREA_BY_ID } from '../../data/areas';
import { PHOTOS } from '../../data/photos';
import type { Comparison } from '../../engine/compare';
import { CATEGORIES, CATEGORY_LABEL, type ScenarioResult } from '../../engine/types';
import { usd, usdSigned } from '../../lib/format';
import { useBaseline } from '../../lib/baselineContext';

/* The detailed views behind "See the full breakdown". */

const name = (r: ScenarioResult) => AREA_BY_ID[r.scenario.areaId].name;
const thumb = (r: ScenarioResult) => PHOTOS[r.scenario.areaId];
const SHORT_CATEGORY: Record<(typeof CATEGORIES)[number], string> = {
  housing: 'Housing',
  transport: 'Getting around',
  taxes: 'Income tax',
  living: 'Everyday living',
  safety: 'Safety',
  oneTime: 'Moving, spread out',
};

/** Per option: which cost categories go up or down versus today, as bars either side of zero. */
export function ChangesPanel({ comparisons }: { comparisons: Comparison[] }) {
  const base = useBaseline();
  if (comparisons.length === 0) return <p className="empty">Add a place to see what changes.</p>;
  const max = Math.max(1, ...comparisons.flatMap((c) => CATEGORIES.map((k) => Math.abs(c.categoryDelta[k]))));
  return (
    <>
      <p className="panel-lede">
        How each place differs from {base.phrase}, per month. Bars to the left are <span className="good">savings</span>, bars to the right are{' '}
        <span className="bad">extra costs</span>.
      </p>
      <div className="change-grid">
        {comparisons.map((c) => {
          const rows = CATEGORIES.filter((k) => Math.abs(c.categoryDelta[k]) >= 5);
          const photo = thumb(c.result);
          return (
            <article key={c.result.scenario.id} className="change-card">
              <header>
                {photo ? <img src={photo.src} alt="" /> : <div className="img-fallback" aria-hidden="true" />}
                <div>
                  <h3>{name(c.result)}</h3>
                  <span className={c.deltaMonthly < 0 ? 'good' : 'bad'}>{c.deltaMonthly < 0 ? `Saves ${usd(c.deltaMonthly)}/mo` : `${usd(c.deltaMonthly)}/mo more`}</span>
                </div>
              </header>
              <ul className="diverging">
                {rows.map((k) => {
                  const v = c.categoryDelta[k];
                  const pct = (Math.abs(v) / max) * 50;
                  return (
                    <li key={k} title={`${CATEGORY_LABEL[k]}: ${usdSigned(v)} a month`}>
                      <span className="dv-label">{SHORT_CATEGORY[k]}</span>
                      <span className="dv-track">
                        <span className={`dv-bar ${v < 0 ? 'neg' : 'pos'}`} style={v < 0 ? { right: '50%', width: `${pct}%` } : { left: '50%', width: `${pct}%` }} />
                        <span className="dv-zero" />
                      </span>
                      <span className={`dv-value ${v < 0 ? 'good' : 'bad'}`}>{usdSigned(v)}</span>
                    </li>
                  );
                })}
                {rows.length === 0 && <li className="dv-none">No category changes by more than $5.</li>}
              </ul>
            </article>
          );
        })}
      </div>
    </>
  );
}

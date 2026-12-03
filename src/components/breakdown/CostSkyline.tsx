import { useState } from 'react';
import { AREA_BY_ID } from '../../data/areas';
import type { Comparison } from '../../engine/compare';
import { CATEGORIES, CATEGORY_LABEL, type Category, type ScenarioResult } from '../../engine/types';
import { usd } from '../../lib/format';
import { squaresFor, SQUARE_DOLLARS } from '../../lib/waffle';
import { useBaseline } from '../../lib/baselineContext';

interface Props {
  results: ScenarioResult[];
  comparisons: Comparison[];
}

/** Each place as a tower of $50 squares, stacked by category: cheaper places are visibly shorter. */
export function CostSkyline({ results, comparisons }: Props) {
  const [hover, setHover] = useState<{ id: string; cat: Category } | null>(null);
  const base = useBaseline();

  return (
    <figure className="skyline" aria-label={`Monthly cost of each place, one square per ${usd(SQUARE_DOLLARS)}`}>
      <ul className="legend" aria-label="Legend">
        {CATEGORIES.map((c, i) => (
          <li key={c}>
            <span className="swatch" style={{ background: `var(--series-${i + 1})` }} />
            {CATEGORY_LABEL[c]}
          </li>
        ))}
      </ul>
      <div className="towers" onMouseLeave={() => setHover(null)}>
        {results.map((r) => {
          const squares = squaresFor(r);
          const c = comparisons.find((x) => x.result.scenario.id === r.scenario.id);
          const active = hover?.id === r.scenario.id ? hover.cat : null;
          return (
            <div key={r.scenario.id} className="tower-col">
              <div className="tower-tip" aria-hidden={!active}>
                {active && (
                  <>
                    <i className="swatch" style={{ background: `var(--series-${CATEGORIES.indexOf(active) + 1})` }} />
                    {CATEGORY_LABEL[active]} <strong>{usd(r.byCategory[active])}</strong>
                  </>
                )}
              </div>
              <div
                className={`tower${active ? ' has-focus' : ''}`}
                role="img"
                aria-label={`${AREA_BY_ID[r.scenario.areaId].name}: ${CATEGORIES.filter((k) => r.byCategory[k] >= 1)
                  .map((k) => `${CATEGORY_LABEL[k]} ${usd(r.byCategory[k])}`)
                  .join(', ')}`}
                onMouseOver={(e) => {
                  const cat = (e.target as HTMLElement).dataset.cat as Category | undefined;
                  if (cat) setHover({ id: r.scenario.id, cat });
                }}
              >
                {squares.map((cat, i) => (
                  <span
                    key={i}
                    data-cat={cat}
                    className={active && active !== cat ? 'dim' : ''}
                    style={{ background: `var(--series-${CATEGORIES.indexOf(cat) + 1})`, animationDelay: `${Math.min(i, 180) * 4}ms` }}
                  />
                ))}
              </div>
              <div className="tower-label">
                <strong title={AREA_BY_ID[r.scenario.areaId].name}>{AREA_BY_ID[r.scenario.areaId].name}</strong>
                <span>
                  {usd(r.monthly)}
                  {r.scenario.isCurrent ? <small> {base.short}</small> : c && c.verdict !== 'wash' ? <em className={c.deltaMonthly < 0 ? 'good' : 'bad'}> {c.deltaMonthly < 0 ? `−${usd(c.deltaMonthly)}` : `+${usd(c.deltaMonthly)}`}</em> : null}
                </span>
              </div>
            </div>
          );
        })}
      </div>
      <figcaption className="viz-note">Each square is {usd(SQUARE_DOLLARS)} a month. Hover over a tower to see each category.</figcaption>
    </figure>
  );
}

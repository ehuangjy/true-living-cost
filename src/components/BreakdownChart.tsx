import { useState } from 'react';
import { AREA_BY_ID } from '../data/areas';
import { CATEGORIES, CATEGORY_LABEL, type Category, type ScenarioResult } from '../engine/types';
import { compactUsd, usd } from '../lib/format';
import { useBaseline } from '../lib/baselineContext';


interface Props {
  results: ScenarioResult[];
}

interface Hover {
  row: number;
  cat: Category;
  x: number;
  y: number;
}

export function BreakdownChart({ results }: Props) {
  const [hover, setHover] = useState<Hover | null>(null);
  const base = useBaseline();
  const max = Math.max(...results.map((r) => CATEGORIES.reduce((s, c) => s + Math.max(0, r.byCategory[c]), 0)));
  const ticks = niceTicks(max);
  const scaleMax = ticks[ticks.length - 1];

  return (
    <figure className="chart" aria-label="Monthly cost of each place, split by category">
      <figcaption>
        <ul className="legend" aria-label="Legend">
          {CATEGORIES.map((c, i) => (
            <li key={c}>
              <span className="swatch" style={{ background: `var(--series-${i + 1})` }} />
              {CATEGORY_LABEL[c]}
            </li>
          ))}
        </ul>
      </figcaption>

      <div className="bars" onMouseLeave={() => setHover(null)}>
        <div className="gridlines" aria-hidden="true">
          {ticks.map((t) => (
            <i key={t} style={{ left: `${(t / scaleMax) * 100}%` }} />
          ))}
        </div>
        {results.map((r, row) => {
          const total = CATEGORIES.reduce((s, c) => s + r.byCategory[c], 0);
          return (
            <div className="bar-row" key={r.scenario.id}>
              <div className="bar-label">
                <span>{AREA_BY_ID[r.scenario.areaId].name}</span>
                {r.scenario.isCurrent && <small>{base.short}</small>}
              </div>
              <div className="bar-track">
                <div className="bar" style={{ width: `${(total / scaleMax) * 100}%` }}>
                  {CATEGORIES.map((c, i) => {
                    const v = r.byCategory[c];
                    if (v <= 0) return null;
                    return (
                      <button
                        type="button"
                        key={c}
                        className="seg"
                        style={{ flexGrow: v, background: `var(--series-${i + 1})` }}
                        aria-label={`${CATEGORY_LABEL[c]}: ${usd(v)} per month`}
                        onMouseMove={(e) => setHover({ row, cat: c, x: e.clientX, y: e.clientY })}
                        onFocus={(e) => {
                          const b = e.currentTarget.getBoundingClientRect();
                          setHover({ row, cat: c, x: b.left + b.width / 2, y: b.top });
                        }}
                        onBlur={() => setHover(null)}
                        onClick={(e) => setHover({ row, cat: c, x: e.clientX, y: e.clientY })}
                      />
                    );
                  })}
                </div>
                <span className="bar-total">{usd(total)}</span>
              </div>
            </div>
          );
        })}
        <div className="axis" aria-hidden="true">
          <div className="bar-label" />
          <div className="axis-track">
            {ticks.map((t) => (
              <span key={t} style={{ left: `${(t / scaleMax) * 100}%` }}>{compactUsd(t)}</span>
            ))}
          </div>
        </div>
      </div>

      {hover && (
        <div className="tooltip" role="status" style={{ left: hover.x, top: hover.y }}>
          <strong>{AREA_BY_ID[results[hover.row].scenario.areaId].name}</strong>
          <span>
            <i className="swatch" style={{ background: `var(--series-${CATEGORIES.indexOf(hover.cat) + 1})` }} />
            {CATEGORY_LABEL[hover.cat]}: {usd(results[hover.row].byCategory[hover.cat])}/mo
          </span>
          {results[hover.row].items
            .filter((it) => it.category === hover.cat)
            .map((it) => (
              <small key={it.label}>
                {it.label}: {usd(it.monthly)}
              </small>
            ))}
        </div>
      )}
    </figure>
  );
}

function niceTicks(max: number): number[] {
  const rough = max / 4;
  const mag = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= rough) ?? 10 * mag;
  const out: number[] = [];
  for (let t = 0; t < max + step; t += step) out.push(t);
  return out;
}

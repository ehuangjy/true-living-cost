import { useRef, useState } from 'react';
import { AREA_BY_ID } from '../../data/areas';
import { recurringMonthly, type Comparison } from '../../engine/compare';
import type { Household, ScenarioResult } from '../../engine/types';
import { usd } from '../../lib/format';

interface Props {
  comparisons: Comparison[];
  current: ScenarioResult;
  hh: Household;
}

const W = 760;
const H = 360;
const M = { top: 18, right: 150, bottom: 40, left: 64 };

interface Line {
  id: string;
  name: string;
  color: string;
  oneTime: number;
  perMonth: number;
  /** Month when the move is paid back, if it is within the stay. */
  breakEven: number | null;
  end: number;
}

const tickLabel = (v: number) => (v === 0 ? '$0' : `${v < 0 ? '−' : ''}$${Math.abs(v) >= 1000 ? `${+(Math.abs(v) / 1000).toFixed(1)}K` : Math.abs(v)}`);

function niceStep(span: number) {
  const rough = span / 5;
  const mag = 10 ** Math.floor(Math.log10(Math.max(rough, 1)));
  return [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= rough) ?? 10 * mag;
}

/**
 * Where you stand after each month of the stay: every move starts below zero by its moving cost,
 * then climbs (or sinks) by the monthly difference. The dot marks the month it pays for itself.
 */
export function PaybackChart({ comparisons, current, hh }: Props) {
  const months = hh.yearsStaying * 12;
  const curRec = recurringMonthly(current, hh);
  const lines: Line[] = comparisons.map((c, i) => {
    const perMonth = curRec - c.recurringMonthly;
    const oneTime = c.result.oneTimeTotal;
    const be = perMonth > 0 ? oneTime / perMonth : null;
    return {
      id: c.result.scenario.id,
      name: AREA_BY_ID[c.result.scenario.areaId].name,
      color: `var(--series-${i + 1})`,
      oneTime,
      perMonth,
      breakEven: be != null && be <= months ? be : null,
      end: -oneTime + perMonth * months,
    };
  });

  const lo = Math.min(0, ...lines.map((l) => Math.min(-l.oneTime, l.end)));
  const hi = Math.max(0, ...lines.map((l) => Math.max(-l.oneTime, l.end)));
  const step = niceStep(hi - lo || 1000);
  const yMin = Math.floor(lo / step) * step;
  const yMax = Math.ceil(hi / step) * step || step;
  const x = (m: number) => M.left + (m / months) * (W - M.left - M.right);
  const y = (v: number) => M.top + ((yMax - v) / (yMax - yMin)) * (H - M.top - M.bottom);
  const ticks: number[] = [];
  for (let v = yMin; v <= yMax + 1e-6; v += step) ticks.push(v);
  const yearTicks = Array.from({ length: hh.yearsStaying + 1 }, (_, i) => i * 12);

  // End labels: keep a label only if it doesn't crowd the one above it; the legend covers the rest.
  const ends = [...lines].sort((a, b) => y(a.end) - y(b.end));
  const labelled = new Set<string>();
  let lastY = -Infinity;
  for (const l of ends) {
    if (y(l.end) - lastY >= 34) {
      labelled.add(l.id);
      lastY = y(l.end);
    }
  }

  const [hoverMonth, setHoverMonth] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const onMove = (e: React.MouseEvent) => {
    const box = svgRef.current!.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    const m = Math.round(((px - M.left) / (W - M.left - M.right)) * months);
    setHoverMonth(m < 0 || m > months ? null : m);
  };
  const valueAt = (l: Line, m: number) => -l.oneTime + l.perMonth * m;

  return (
    <figure className="payback-chart">
      {lines.length > 1 && (
        <ul className="legend" aria-label="Legend">
          {lines.map((l) => (
            <li key={l.id}>
              <span className="line-key" style={{ background: l.color }} />
              {l.name}
            </li>
          ))}
        </ul>
      )}
      <div className="pc-wrap">
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Running total after moving, month by month" onMouseMove={onMove} onMouseLeave={() => setHoverMonth(null)}>
          <rect x={M.left} y={y(0)} width={W - M.left - M.right} height={y(yMin) - y(0)} className="pc-under" />
          {yMin < 0 && (
            <text x={W - M.right - 10} y={y(yMin) - 10} className="pc-zone" textAnchor="end">
              Paying off the move
            </text>
          )}
          {yMax > 0 && (
            <text x={M.left + 10} y={M.top + 14} className="pc-zone">
              Ahead
            </text>
          )}
          {ticks.map((v) => (
            <g key={v}>
              <line x1={M.left} x2={W - M.right} y1={y(v)} y2={y(v)} className={v === 0 ? 'pc-zero' : 'pc-grid'} />
              <text x={M.left - 10} y={y(v)} className="pc-tick" textAnchor="end" dominantBaseline="central">
                {tickLabel(v)}
              </text>
            </g>
          ))}
          {yearTicks.map((m) => (
            <text key={m} x={x(m)} y={H - M.bottom + 22} className="pc-tick" textAnchor="middle">
              {m === 0 ? 'Move' : `${m / 12} yr`}
            </text>
          ))}
          {lines.map((l) => (
            <g key={l.id}>
              <line x1={x(0)} y1={y(-l.oneTime)} x2={x(months)} y2={y(l.end)} stroke={l.color} className="pc-line" pathLength={1} />
              {l.breakEven != null && <circle cx={x(l.breakEven)} cy={y(0)} r={5.5} fill={l.color} className="pc-dot" />}
              {labelled.has(l.id) && (
                <text x={x(months) + 10} y={y(l.end)} className="pc-end" dominantBaseline="central">
                  <tspan x={x(months) + 10} dy="-0.5em">{l.name.length > 18 ? `${l.name.slice(0, 17)}…` : l.name}</tspan>
                  <tspan x={x(months) + 10} dy="1.25em" className={l.end >= 0 ? 'pc-good' : 'pc-bad'}>
                    {l.end >= 0 ? `${usd(l.end)} ahead` : `${usd(l.end)} behind`}
                  </tspan>
                </text>
              )}
            </g>
          ))}
          {hoverMonth != null && <line x1={x(hoverMonth)} x2={x(hoverMonth)} y1={M.top} y2={H - M.bottom} className="pc-cross" />}
        </svg>
        {hoverMonth != null && (
          <div
            className="pc-tip"
            style={{
              left: `${(x(hoverMonth) / W) * 100}%`,
              transform: x(hoverMonth) / W > 0.62 ? 'translateX(calc(-100% - 12px))' : 'translateX(12px)',
            }}
          >
            <strong>{hoverMonth === 0 ? 'Moving day' : `After ${hoverMonth} month${hoverMonth === 1 ? '' : 's'}`}</strong>
            {lines.map((l) => {
              const v = valueAt(l, hoverMonth);
              return (
                <span key={l.id}>
                  <i style={{ background: l.color }} />
                  {l.name}: <b className={v >= 0 ? 'good' : 'bad'}>{v >= 0 ? `${usd(v)} ahead` : `${usd(v)} behind`}</b>
                </span>
              );
            })}
          </div>
        )}
      </div>
    </figure>
  );
}

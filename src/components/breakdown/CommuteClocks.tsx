import { AREA_BY_ID } from '../../data/areas';
import type { ScenarioResult } from '../../engine/types';
import { useBaseline } from '../../lib/baselineContext';

interface Props {
  results: ScenarioResult[];
}

const R = 30; // radius of the stroke that paints the wedge (stroke width = 2R fills the disc)
const C = 2 * Math.PI * R;

/** One clock face per place: the one-way commute fills that share of an hour. */
export function CommuteClocks({ results }: Props) {
  const current = results.find((r) => r.scenario.isCurrent);
  const base = useBaseline();
  return (
    <ul className="clocks">
      {results.map((r) => {
        const min = r.inputs.commuteMinutes;
        const frac = Math.min(1, min / 60);
        const hours = r.commuteHoursPerMonth;
        const diff = current && !r.scenario.isCurrent ? hours - current.commuteHoursPerMonth : 0;
        const name = AREA_BY_ID[r.scenario.areaId].name;
        return (
          <li key={r.scenario.id} className={r.scenario.isCurrent ? 'is-now' : ''}>
            <svg viewBox="0 0 160 160" role="img" aria-label={`${name}: ${min} minutes each way, about ${Math.round(hours)} hours a month`}>
              <circle cx="80" cy="80" r="74" className="dial" />
              {Array.from({ length: 12 }, (_, i) => {
                const a = (i / 12) * Math.PI * 2;
                const long = i % 3 === 0;
                return (
                  <line
                    key={i}
                    x1={80 + Math.sin(a) * (long ? 58 : 62)}
                    y1={80 - Math.cos(a) * (long ? 58 : 62)}
                    x2={80 + Math.sin(a) * 68}
                    y2={80 - Math.cos(a) * 68}
                    className={long ? 'tick long' : 'tick'}
                  />
                );
              })}
              <circle
                cx="80"
                cy="80"
                r={R}
                className="wedge"
                strokeWidth={R * 2}
                strokeDasharray={C}
                strokeDashoffset={C * (1 - frac)}
                transform="rotate(-90 80 80)"
                style={{ ['--c' as string]: C }}
              />
              <circle cx="80" cy="80" r="27" className="hub" />
              <text x="80" y="80" className="clock-min" textAnchor="middle" dominantBaseline="central">
                {min > 60 ? '60+' : min}
              </text>
              <text x="80" y="99" className="clock-unit" textAnchor="middle">
                min
              </text>
            </svg>
            <strong title={name}>{name}</strong>
            <span className="clock-hours">
              {Math.round(hours)} hr a month
              {r.scenario.isCurrent ? <small> {base.short}</small> : Math.abs(diff) >= 1 ? <em className={diff < 0 ? 'good' : 'bad'}> {diff < 0 ? '−' : '+'}{Math.round(Math.abs(diff))} hr</em> : null}
            </span>
            <span className="clock-days">≈ {Math.round((hours * 12) / 24)} days a year</span>
          </li>
        );
      })}
    </ul>
  );
}

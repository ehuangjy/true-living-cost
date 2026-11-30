import { AREA_BY_ID } from '../data/areas';
import type { Comparison } from '../engine/compare';
import type { Household } from '../engine/types';
import { usd } from '../lib/format';

interface Props {
  comparisons: Comparison[];
  hh: Household;
}

const ICON = { saves: '▼', costs: '▲', wash: '≈' } as const;
const WORD = { saves: 'Saves', costs: 'Costs more', wash: 'About the same' } as const;

export function Verdicts({ comparisons, hh }: Props) {
  if (comparisons.length === 0) return <p className="empty">Add an option to compare against where you live now.</p>;
  return (
    <div className="verdicts">
      {comparisons.map((c) => {
        const area = AREA_BY_ID[c.result.scenario.areaId];
        const yearly = -c.deltaMonthly * 12;
        const stay = hh.yearsStaying;
        return (
          <article key={c.result.scenario.id} className={`verdict v-${c.verdict}`}>
            <h3>{area.name}</h3>
            <div className="verdict-figure">
              <span className="status" aria-hidden="true">{ICON[c.verdict]}</span>
              <span className="status-word">{WORD[c.verdict]}</span>
              {c.verdict !== 'wash' && <span className="figure">{usd(c.deltaMonthly)}<small>/mo</small></span>}
            </div>
            <p className="headline">{c.headline}</p>
            {c.drivers.length > 0 && (
              <ul className="drivers">
                {c.drivers.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            )}
            <dl className="facts">
              <div>
                <dt>Per year</dt>
                <dd>{yearly >= 0 ? `${usd(yearly)} saved` : `${usd(yearly)} extra`}</dd>
              </div>
              <div>
                <dt>Over {stay} yr{stay > 1 ? 's' : ''}, after moving costs</dt>
                <dd>{yearly >= 0 ? `${usd(yearly * stay)} saved` : `${usd(yearly * stay)} extra`}</dd>
              </div>
              <div>
                <dt>Moving costs paid back</dt>
                <dd>{c.breakEvenMonths == null ? 'Never' : c.breakEvenMonths < 1 ? 'Within a month' : `In ${Math.ceil(c.breakEvenMonths)} months`}</dd>
              </div>
            </dl>
          </article>
        );
      })}
    </div>
  );
}

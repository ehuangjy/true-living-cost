import { AREA_BY_ID } from '../data/areas';
import { CATEGORIES, CATEGORY_LABEL, type Household, type ScenarioResult } from '../engine/types';
import { usd, usdSigned } from '../lib/format';

interface Props {
  results: ScenarioResult[];
  hh: Household;
}

export function LineItemTable({ results, hh }: Props) {
  const current = results.find((r) => r.scenario.isCurrent)!;
  const valueOf = (r: ScenarioResult, label: string) => r.items.find((it) => it.label === label)?.monthly ?? 0;

  return (
    <div className="table-wrap">
      <table className="line-items">
        <caption>Every line item, per month</caption>
        <thead>
          <tr>
            <th scope="col">Item</th>
            {results.map((r) => (
              <th scope="col" key={r.scenario.id}>
                {AREA_BY_ID[r.scenario.areaId].name}
                {r.scenario.isCurrent && <small> (now)</small>}
              </th>
            ))}
          </tr>
        </thead>
        {CATEGORIES.map((cat, ci) => {
          const labels = Array.from(new Set(results.flatMap((r) => r.items.filter((it) => it.category === cat).map((it) => it.label))));
          if (labels.length === 0) return null;
          return (
            <tbody key={cat}>
              <tr className="cat-row">
                <th scope="rowgroup">
                  <span className="swatch" style={{ background: `var(--series-${ci + 1})` }} />
                  {CATEGORY_LABEL[cat]}
                </th>
                {results.map((r) => (
                  <td key={r.scenario.id}>
                    {usd(r.byCategory[cat])}
                    {!r.scenario.isCurrent && <Delta n={r.byCategory[cat] - current.byCategory[cat]} />}
                  </td>
                ))}
              </tr>
              {labels.map((label) => (
                <tr key={label}>
                  <th scope="row" className="sub">{label}</th>
                  {results.map((r) => (
                    <td key={r.scenario.id}>{usd(valueOf(r, label))}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          );
        })}
        <tbody>
          <tr className="time-row">
            <th scope="row">Commute time</th>
            {results.map((r) => (
              <td key={r.scenario.id}>
                {Math.round(r.commuteHoursPerMonth)} hr ≈ {usd(r.timeValueMonthly)}
                {hh.countTimeAsMoney ? '' : <small className="muted"> (not in total)</small>}
              </td>
            ))}
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">True monthly cost</th>
            {results.map((r) => (
              <td key={r.scenario.id}>
                {usd(r.monthly)}
                {!r.scenario.isCurrent && <Delta n={r.monthly - current.monthly} />}
              </td>
            ))}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

function Delta({ n }: { n: number }) {
  if (Math.abs(n) < 1) return null;
  return <small className={`delta ${n < 0 ? 'down' : 'up'}`}>{usdSigned(n)}</small>;
}

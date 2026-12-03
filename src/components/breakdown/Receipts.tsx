import { AREA_BY_ID } from '../../data/areas';
import { CATEGORIES, CATEGORY_LABEL, type Household, type ScenarioResult } from '../../engine/types';
import { usd } from '../../lib/format';
import { useBaseline } from '../../lib/baselineContext';

interface Props {
  results: ScenarioResult[];
  hh: Household;
  /** List every item under its category, not just the category totals. */
  itemized?: boolean;
}

/** Every line item, as one paper receipt per place. A thin bar under each category shows its share of the total. */
export function Receipts({ results, hh, itemized = false }: Props) {
  const base = useBaseline();
  return (
    <ul className="receipts">
      {results.map((r) => {
        const cash = CATEGORIES.reduce((t, c) => t + r.byCategory[c], 0);
        const name = AREA_BY_ID[r.scenario.areaId].name;
        return (
          <li key={r.scenario.id} className={`paper${r.scenario.isCurrent ? ' is-now' : ''}`}>
            <header>
              <strong title={name}>{name}</strong>
              <span>{r.scenario.isCurrent ? base.tag : 'Per month'}</span>
            </header>
            {CATEGORIES.filter((c) => r.byCategory[c] >= 1).map((c, i) => {
              const items = r.items.filter((it) => it.category === c && it.monthly >= 0.5);
              return (
                <section key={c} className="paper-cat">
                  <div className="paper-cat-head">
                    <i style={{ background: `var(--series-${CATEGORIES.indexOf(c) + 1})` }} />
                    <span>{CATEGORY_LABEL[c]}</span>
                    <b>{usd(r.byCategory[c])}</b>
                  </div>
                  <span className="paper-share" aria-hidden="true">
                    <span style={{ width: `${(r.byCategory[c] / cash) * 100}%`, background: `var(--series-${CATEGORIES.indexOf(c) + 1})`, animationDelay: `${i * 70}ms` }} />
                  </span>
                  {itemized && items.length > 1 && (
                  <ul>
                    {items.map((it) => (
                      <li key={it.label}>
                        <span>{it.label}</span>
                        <span>{usd(it.monthly)}</span>
                      </li>
                    ))}
                  </ul>
                  )}
                </section>
              );
            })}
            <footer>
              <span>Total</span>
              <strong>{usd(r.monthly)}</strong>
            </footer>
            {!hh.countTimeAsMoney && r.commuteHoursPerMonth > 0 && (
              <p className="paper-note">
                Plus {Math.round(r.commuteHoursPerMonth)} hr of commuting (≈ {usd(r.timeValueMonthly)}), not in the total
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}

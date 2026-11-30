import type { ReactNode } from 'react';
import { AREA_BY_ID } from '../../data/areas';
import type { Comparison } from '../../engine/compare';
import type { Category, Household, ScenarioResult } from '../../engine/types';
import { usd } from '../../lib/format';
import { IconArrowRight, IconBasket, IconBox, IconHome, IconLandmark, IconShield, IconTrain } from '../site/Icons';

interface Props {
  results: ScenarioResult[];
  comparisons: Comparison[];
  current: ScenarioResult;
  best: Comparison | null;
  hh: Household;
  onFullBreakdown: () => void;
}

const ICON: Record<Category, ReactNode> = {
  housing: <IconHome size={18} />,
  transport: <IconTrain size={18} />,
  taxes: <IconLandmark size={18} />,
  living: <IconBasket size={18} />,
  safety: <IconShield size={18} />,
  oneTime: <IconBox size={18} />,
};

/** One plain sentence per cost category that changes. */
function reason(cat: Category, delta: number, current: ScenarioResult, alt: ScenarioResult, hh: Household): string {
  const amt = usd(delta);
  const less = delta < 0;
  switch (cat) {
    case 'housing':
      return `Rent and utilities are ${amt} ${less ? 'lower' : 'higher'}`;
    case 'taxes':
      if (less && current.inputs.tax === 'NYC' && alt.inputs.tax !== 'NYC') return `No NYC city income tax, ${amt} less`;
      return `Income tax is ${amt} ${less ? 'lower' : 'higher'}`;
    case 'transport':
      return `Getting around costs ${amt} ${less ? 'less' : 'more'}`;
    case 'living':
      return `Groceries and everyday costs are ${amt} ${less ? 'lower' : 'higher'}`;
    case 'safety':
      return `Safety-related costs are ${amt} ${less ? 'lower' : 'higher'}`;
    case 'oneTime':
      return `Moving costs add ${amt}, spread over ${hh.yearsStaying} year${hh.yearsStaying > 1 ? 's' : ''}`;
  }
}

/**
 * The simple version of "how do these places compare": one total bar per place, and the few
 * reasons the best option differs. Everything else lives on the full breakdown page.
 */
export function CompareSummary({ results, comparisons, current, best, hh, onFullBreakdown }: Props) {
  const max = Math.max(...results.map((r) => r.monthly));
  const focus = best && best.verdict === 'saves' ? best : comparisons.reduce<Comparison | null>((a, c) => (!a || c.deltaMonthly < a.deltaMonthly ? c : a), null);
  const focusName = focus ? AREA_BY_ID[focus.result.scenario.areaId].name : '';
  const reasons = focus
    ? (Object.keys(focus.categoryDelta) as Category[])
        .filter((k) => Math.abs(focus.categoryDelta[k]) >= 15)
        .sort((a, b) => Math.abs(focus.categoryDelta[b]) - Math.abs(focus.categoryDelta[a]))
        .slice(0, 3)
    : [];
  const commuteDiff = focus && hh.workHub !== 'REMOTE' ? focus.result.inputs.commuteMinutes - current.inputs.commuteMinutes : 0;

  return (
    <div className="summary-grid">
      <figure className="totals" aria-label="True monthly cost of each place">
        <figcaption>True monthly cost</figcaption>
        <ul>
          {results.map((r) => {
            const c = comparisons.find((x) => x.result.scenario.id === r.scenario.id);
            const isBest = !!best && best.verdict === 'saves' && best.result.scenario.id === r.scenario.id;
            return (
              <li key={r.scenario.id} className={`${r.scenario.isCurrent ? 'is-now' : ''}${isBest ? ' is-best' : ''}`}>
                <span className="tot-name">
                  {AREA_BY_ID[r.scenario.areaId].name}
                  {r.scenario.isCurrent && <small>now</small>}
                </span>
                <span className="tot-track">
                  <span className="tot-bar" style={{ width: `${(r.monthly / max) * 100}%` }} />
                </span>
                <span className="tot-value">
                  <strong>{usd(r.monthly)}</strong>
                  {c && c.verdict !== 'wash' && <em className={c.deltaMonthly < 0 ? 'good' : 'bad'}>{c.deltaMonthly < 0 ? `−${usd(c.deltaMonthly)}` : `+${usd(c.deltaMonthly)}`}</em>}
                </span>
              </li>
            );
          })}
        </ul>
      </figure>

      {focus && (
        <div className="why">
          <h3>{focus.verdict === 'saves' ? `Why ${focusName} costs less` : `Why ${focusName} doesn’t save money`}</h3>
          <ul>
            {reasons.map((k) => {
              const d = focus.categoryDelta[k];
              return (
                <li key={k} className={d < 0 ? 'down' : 'up'}>
                  <span className="why-icon" aria-hidden="true">{ICON[k]}</span>
                  <span>{reason(k, d, current, focus.result, hh)}</span>
                  <span className="why-sign" aria-hidden="true">{d < 0 ? '▼' : '▲'}</span>
                </li>
              );
            })}
            {Math.abs(commuteDiff) >= 3 && (
              <li className={commuteDiff < 0 ? 'down' : 'up'}>
                <span className="why-icon" aria-hidden="true"><IconTrain size={18} /></span>
                <span>
                  Commute is {Math.abs(commuteDiff)} min {commuteDiff < 0 ? 'shorter' : 'longer'} each way
                </span>
                <span className="why-sign" aria-hidden="true">{commuteDiff < 0 ? '▼' : '▲'}</span>
              </li>
            )}
          </ul>
          <button type="button" className="btn-primary" onClick={onFullBreakdown}>
            See the full breakdown <IconArrowRight size={18} />
          </button>
          <p className="why-note">Every cost category, commute time, how fast a move pays off, and each line item.</p>
        </div>
      )}
    </div>
  );
}

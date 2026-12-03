import type { ReactNode } from 'react';
import { AREA_BY_ID } from '../../data/areas';
import type { Comparison } from '../../engine/compare';
import type { Category, Household, ScenarioResult } from '../../engine/types';
import { usd } from '../../lib/format';
import { reasonsFor } from '../../lib/reasons';
import { IconArrowRight, IconBasket, IconBox, IconHome, IconLandmark, IconShield, IconTrain } from '../site/Icons';
import { useBaseline } from '../../lib/baselineContext';

interface Props {
  results: ScenarioResult[];
  comparisons: Comparison[];
  current: ScenarioResult;
  best: Comparison | null;
  hh: Household;
  onFullBreakdown: () => void;
}

const ICON: Record<Category | 'commute', ReactNode> = {
  commute: <IconTrain size={18} />,
  housing: <IconHome size={18} />,
  transport: <IconTrain size={18} />,
  taxes: <IconLandmark size={18} />,
  living: <IconBasket size={18} />,
  safety: <IconShield size={18} />,
  oneTime: <IconBox size={18} />,
};

/**
 * The simple version of "how do these places compare": one total bar per place, and the few
 * reasons the best option differs. Everything else lives on the full breakdown page.
 */
export function CompareSummary({ results, comparisons, current, best, hh, onFullBreakdown }: Props) {
  const base = useBaseline();
  const max = Math.max(...results.map((r) => r.monthly));
  const focus = best && best.verdict === 'saves' ? best : comparisons.reduce<Comparison | null>((a, c) => (!a || c.deltaMonthly < a.deltaMonthly ? c : a), null);
  const focusName = focus ? AREA_BY_ID[focus.result.scenario.areaId].name : '';
  const reasons = focus ? reasonsFor(focus, current, hh) : [];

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
                  {r.scenario.isCurrent && <small>{base.short}</small>}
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
            {reasons.map((r) => (
              <li key={r.key} className={r.delta < 0 ? 'down' : 'up'}>
                <span className="why-icon" aria-hidden="true">{ICON[r.key]}</span>
                <span>{r.text}</span>
                <span className="why-sign" aria-hidden="true">{r.delta < 0 ? '▼' : '▲'}</span>
              </li>
            ))}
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

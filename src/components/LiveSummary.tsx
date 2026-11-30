import { AREA_BY_ID } from '../data/areas';
import type { Comparison } from '../engine/compare';
import type { ScenarioResult } from '../engine/types';
import { usd } from '../lib/format';

interface Props {
  current: ScenarioResult;
  comparisons: Comparison[];
}

/** Compact, always-visible readout so edits anywhere show their effect immediately. */
export function LiveSummary({ current, comparisons }: Props) {
  return (
    <section className="live" aria-labelledby="live-title" aria-live="polite">
      <h2 id="live-title">True cost per month</h2>
      <div className="live-row is-now">
        <span>{AREA_BY_ID[current.scenario.areaId].name} <small>now</small></span>
        <strong>{usd(current.monthly)}</strong>
      </div>
      {comparisons.map((c) => (
        <div key={c.result.scenario.id} className={`live-row l-${c.verdict}`}>
          <span>{AREA_BY_ID[c.result.scenario.areaId].name}</span>
          <strong>{usd(c.result.monthly)}</strong>
          <em>
            {c.verdict === 'wash' ? '≈ same' : c.verdict === 'saves' ? `▼ ${usd(c.deltaMonthly)}` : `▲ ${usd(c.deltaMonthly)}`}
          </em>
        </div>
      ))}
    </section>
  );
}

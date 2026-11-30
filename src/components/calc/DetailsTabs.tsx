import { AREA_BY_ID } from '../../data/areas';
import { PHOTOS } from '../../data/photos';
import type { Comparison } from '../../engine/compare';
import { CATEGORIES, CATEGORY_LABEL, type Household, type ScenarioResult } from '../../engine/types';
import { usd, usdSigned } from '../../lib/format';
import { BreakdownChart } from '../BreakdownChart';
import { LineItemTable } from '../LineItemTable';

export type DetailTab = 'costs' | 'changes' | 'time' | 'payback' | 'items';

const TABS: { id: DetailTab; label: string }[] = [
  { id: 'costs', label: 'Monthly costs' },
  { id: 'changes', label: 'What changes' },
  { id: 'time', label: 'Commute & time' },
  { id: 'payback', label: 'Moving & payback' },
  { id: 'items', label: 'Every line item' },
];

interface Props {
  tab: DetailTab;
  onTab: (t: DetailTab) => void;
  results: ScenarioResult[];
  comparisons: Comparison[];
  hh: Household;
}

const name = (r: ScenarioResult) => AREA_BY_ID[r.scenario.areaId].name;
const SHORT_CATEGORY: Record<(typeof CATEGORIES)[number], string> = {
  housing: 'Housing',
  transport: 'Getting around',
  taxes: 'Income tax',
  living: 'Everyday living',
  safety: 'Safety',
  oneTime: 'Moving, spread out',
};
const thumb = (r: ScenarioResult) => PHOTOS[r.scenario.areaId];

export function DetailsTabs({ tab, onTab, results, comparisons, hh }: Props) {
  return (
    <div className="details">
      <div className="tabs" role="tablist" aria-label="Compare the details">
        {TABS.map((t) => (
          <button
            key={t.id}
            id={`tab-${t.id}`}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            className={tab === t.id ? 'on' : ''}
            onClick={() => onTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="tab-panel" role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === 'costs' && (
          <>
            <p className="panel-lede">What each place costs in a typical month, split by category. Hover over a bar for the details.</p>
            <BreakdownChart results={results} />
          </>
        )}
        {tab === 'changes' && <ChangesPanel comparisons={comparisons} />}
        {tab === 'time' && <TimePanel results={results} hh={hh} />}
        {tab === 'payback' && <PaybackPanel comparisons={comparisons} hh={hh} />}
        {tab === 'items' && <LineItemTable results={results} hh={hh} />}
      </div>
    </div>
  );
}

/** Per option: which cost categories go up or down versus today, as bars either side of zero. */
function ChangesPanel({ comparisons }: { comparisons: Comparison[] }) {
  if (comparisons.length === 0) return <p className="empty">Add a place to see what changes.</p>;
  const max = Math.max(1, ...comparisons.flatMap((c) => CATEGORIES.map((k) => Math.abs(c.categoryDelta[k]))));
  return (
    <>
      <p className="panel-lede">
        How each place differs from where you live now, per month. Bars to the left are <span className="good">savings</span>, bars to the right are{' '}
        <span className="bad">extra costs</span>.
      </p>
      <div className="change-grid">
        {comparisons.map((c) => {
          const rows = CATEGORIES.filter((k) => Math.abs(c.categoryDelta[k]) >= 5);
          const photo = thumb(c.result);
          return (
            <article key={c.result.scenario.id} className="change-card">
              <header>
                {photo ? <img src={photo.src} alt="" /> : <div className="img-fallback" aria-hidden="true" />}
                <div>
                  <h3>{name(c.result)}</h3>
                  <span className={c.deltaMonthly < 0 ? 'good' : 'bad'}>{c.deltaMonthly < 0 ? `Saves ${usd(c.deltaMonthly)}/mo` : `${usd(c.deltaMonthly)}/mo more`}</span>
                </div>
              </header>
              <ul className="diverging">
                {rows.map((k) => {
                  const v = c.categoryDelta[k];
                  const pct = (Math.abs(v) / max) * 50;
                  return (
                    <li key={k} title={`${CATEGORY_LABEL[k]}: ${usdSigned(v)} a month`}>
                      <span className="dv-label">{SHORT_CATEGORY[k]}</span>
                      <span className="dv-track">
                        <span className={`dv-bar ${v < 0 ? 'neg' : 'pos'}`} style={v < 0 ? { right: '50%', width: `${pct}%` } : { left: '50%', width: `${pct}%` }} />
                        <span className="dv-zero" />
                      </span>
                      <span className={`dv-value ${v < 0 ? 'good' : 'bad'}`}>{usdSigned(v)}</span>
                    </li>
                  );
                })}
                {rows.length === 0 && <li className="dv-none">No category changes by more than $5.</li>}
              </ul>
            </article>
          );
        })}
      </div>
    </>
  );
}

/** Hours spent commuting each month, one bar per place. */
function TimePanel({ results, hh }: { results: ScenarioResult[]; hh: Household }) {
  if (hh.workHub === 'REMOTE') return <p className="empty">You work from home, so there’s no commute to compare.</p>;
  const max = Math.max(1, ...results.map((r) => r.commuteHoursPerMonth));
  return (
    <>
      <p className="panel-lede">
        Time spent getting to work and back each month, at {hh.officeDaysPerWeek} office day{hh.officeDaysPerWeek === 1 ? '' : 's'} a week.
        {hh.countTimeAsMoney ? ` It’s counted in your totals at ${usd(hh.valueOfTime)} an hour.` : ` At ${usd(hh.valueOfTime)} an hour, it isn’t counted in your totals. You can change that under More.`}
      </p>
      <ul className="hbars">
        {results.map((r) => (
          <li key={r.scenario.id}>
            <span className="hb-label">
              {name(r)}
              {r.scenario.isCurrent && <small> now</small>}
            </span>
            <span className="hb-track">
              <span className="hb-bar" style={{ width: `${(r.commuteHoursPerMonth / max) * 100}%` }} />
            </span>
            <span className="hb-value">
              <strong>{Math.round(r.commuteHoursPerMonth)} hr</strong> a month · {r.inputs.commuteMinutes} min each way
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

/** One-time moving costs against monthly savings, on a timeline the length of the planned stay. */
function PaybackPanel({ comparisons, hh }: { comparisons: Comparison[]; hh: Household }) {
  if (comparisons.length === 0) return <p className="empty">Add a place to see how fast a move pays for itself.</p>;
  const months = hh.yearsStaying * 12;
  return (
    <>
      <p className="panel-lede">
        Moving costs money up front. Each bar is your {hh.yearsStaying}-year stay: the grey part is the time spent earning back the move, the green part is time
        you’re ahead.
      </p>
      <ul className="payback">
        {comparisons.map((c) => {
          const be = c.breakEvenMonths;
          const pays = be != null && be <= months;
          // deltaMonthly already spreads moving costs over the stay, so this is the net result after moving.
          const net = -c.deltaMonthly * months;
          return (
            <li key={c.result.scenario.id}>
              <div className="pb-head">
                <strong>{name(c.result)}</strong>
                <span>
                  {usd(c.result.oneTimeTotal)} to move ·{' '}
                  {pays ? (be! < 1 ? 'paid back within a month' : `paid back in ${Math.ceil(be!)} months`) : 'never pays back'}
                </span>
              </div>
              <div className="pb-track" aria-hidden="true">
                {pays ? (
                  <>
                    <span className="pb-repay" style={{ width: `${Math.max(1.5, (Math.ceil(be!) / months) * 100)}%` }} />
                    <span className="pb-ahead" />
                  </>
                ) : (
                  <span className="pb-behind" />
                )}
              </div>
              <div className="pb-foot">
                <span>Move</span>
                <span className={net >= 0 ? 'good' : 'bad'}>
                  {net >= 0 ? `${usd(net)} ahead` : `${usd(net)} behind`} after {hh.yearsStaying} year{hh.yearsStaying > 1 ? 's' : ''}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

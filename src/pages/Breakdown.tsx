import { useRef, type ReactNode } from 'react';
import { AREA_BY_ID } from '../data/areas';
import { PHOTOS } from '../data/photos';
import { BreakdownChart } from '../components/BreakdownChart';
import { LineItemTable } from '../components/LineItemTable';
import { ChangesPanel, PaybackPanel, TimePanel } from '../components/calc/DetailPanels';
import { IconArrowRight, IconBox, IconChart, IconCompare, IconInfo, IconTrain } from '../components/site/Icons';
import { useComparison } from '../lib/useComparison';
import type { AppState } from '../lib/state';
import { usd } from '../lib/format';

export type BreakdownSection = 'costs' | 'changes' | 'time' | 'payback' | 'items';

interface Props {
  state: AppState;
  onBack: () => void;
}

/** The full detail behind the calculator's simple summary, laid out as a report. */
export function Breakdown({ state, onBack }: Props) {
  const { hh, results, current, comparisons } = useComparison(state);
  const refs = useRef<Partial<Record<BreakdownSection, HTMLElement | null>>>({});
  const curName = AREA_BY_ID[current.scenario.areaId].name;
  const n = comparisons.length;


  const sections: { id: BreakdownSection; nav: string; title: string; sub?: string; icon: ReactNode; body: ReactNode }[] = [
    {
      id: 'costs',
      nav: 'Monthly costs',
      title: 'Monthly costs by category',
      sub: 'What each place costs in a typical month. Hover over a bar for the details.',
      icon: <IconChart size={20} />,
      body: <BreakdownChart results={results} />,
    },
    { id: 'changes', nav: 'What changes', title: 'What changes if you move', icon: <IconCompare size={20} />, body: <ChangesPanel comparisons={comparisons} /> },
    { id: 'time', nav: 'Commute & time', title: 'Commute and time', icon: <IconTrain size={20} />, body: <TimePanel results={results} hh={hh} /> },
    { id: 'payback', nav: 'Moving & payback', title: 'Moving and payback', icon: <IconBox size={20} />, body: <PaybackPanel comparisons={comparisons} hh={hh} /> },
    { id: 'items', nav: 'Every line item', title: 'Every line item', sub: 'All the numbers behind the totals, per month.', icon: <IconInfo size={20} />, body: <LineItemTable results={results} hh={hh} /> },
  ];

  return (
    <div className="breakdown">
      <section className="bd-hero" aria-labelledby="bd-title">
        <div className="container">
          <button type="button" className="back-link" onClick={onBack}>
            <IconArrowRight size={16} style={{ transform: 'rotate(180deg)' }} /> Back to your comparison
          </button>
          <h1 id="bd-title">Full breakdown</h1>
          <p className="calc-lede">
            <strong>{curName}</strong>, where you live now, against {n} place{n === 1 ? '' : 's'}. Figures are per month unless noted.
          </p>
          <ul className="bd-places" aria-label="Places in this breakdown">
            {results.map((r) => {
              const c = comparisons.find((x) => x.result.scenario.id === r.scenario.id);
              const photo = PHOTOS[r.scenario.areaId];
              return (
                <li key={r.scenario.id} className={r.scenario.isCurrent ? 'is-now' : ''}>
                  {photo ? <img src={photo.src} alt="" /> : <div className="img-fallback" aria-hidden="true" />}
                  <div>
                    <strong>{AREA_BY_ID[r.scenario.areaId].name}</strong>
                    <span>
                      {usd(r.monthly)}/mo
                      {r.scenario.isCurrent ? ' · now' : c && c.verdict !== 'wash' ? (
                        <em className={c.deltaMonthly < 0 ? 'good' : 'bad'}> · {c.deltaMonthly < 0 ? `saves ${usd(c.deltaMonthly)}` : `${usd(c.deltaMonthly)} more`}</em>
                      ) : null}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <nav className="bd-nav" aria-label="Sections">
        <div className="container">
          {sections.map((s) => (
            <button key={s.id} type="button" onClick={() => refs.current[s.id]?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
              {s.nav}
            </button>
          ))}
        </div>
      </nav>

      <div className="container bd-body">
        {sections.map((s) => (
          <section key={s.id} className="bd-section" aria-labelledby={`bd-${s.id}`} ref={(el) => { refs.current[s.id] = el; }}>
            <div className="section-head-row">
              <span className="section-icon" aria-hidden="true">{s.icon}</span>
              <div className="section-head-text">
                <h2 id={`bd-${s.id}`}>{s.title}</h2>
                {s.sub && <p className="section-sub">{s.sub}</p>}
              </div>
            </div>
            {s.body}
          </section>
        ))}
        <button type="button" className="btn-outline bd-back-bottom" onClick={onBack}>
          Back to your comparison
        </button>
      </div>
    </div>
  );
}

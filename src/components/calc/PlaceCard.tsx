import { AREA_BY_ID, LIVE_INFO } from '../../data/areas';
import { PHOTOS } from '../../data/photos';
import type { Comparison } from '../../engine/compare';
import type { Household, ScenarioResult } from '../../engine/types';
import type { GoalCheck } from '../../lib/profile';
import { usd } from '../../lib/format';
import { IconHome, IconLandmark, IconTrain } from '../site/Icons';

interface Props {
  result: ScenarioResult;
  comparison?: Comparison;
  hh: Household;
  isBest?: boolean;
  /** How this place does against the user's goals. */
  checks?: GoalCheck[];
  /** Show the apartment size, when places differ in size. */
  sizeLabel?: string;
  onEdit: () => void;
  onRemove?: () => void;
}

const GOAL_SHORT = { save: 'Savings', space: 'Space', commute: 'Commute', safety: 'Safety', explore: 'Explore' } as const;
const CITY_TAX = { NYC: 'NYC', NY: 'None', YONKERS: 'Yonkers', NJ: 'None' } as const;

export function PlaceCard({ result, comparison: c, hh, isBest, checks, sizeLabel, onEdit, onRemove }: Props) {
  const s = result.scenario;
  const area = AREA_BY_ID[s.areaId];
  const photo = PHOTOS[area.id];
  const inp = result.inputs;
  const rentSource = 'rent' in s.overrides ? 'Your rent' : LIVE_INFO[area.id]?.rent1br ? 'Live estimate from Zillow rent data' : 'Our estimate';
  const edited = Object.keys(s.overrides).length;
  const remote = hh.workHub === 'REMOTE';

  return (
    <article className={`place${s.isCurrent ? ' is-current' : ''}${isBest ? ' is-best' : ''}`}>
      <div className="place-media">
        {photo ? <img src={photo.src} alt={photo.alt} loading="lazy" decoding="async" /> : <div className="img-fallback" aria-hidden="true" />}
        <span className={`place-tag${s.isCurrent ? ' is-now' : ''}`}>{s.isCurrent ? 'Where you live now' : isBest ? 'Best value' : area.region}</span>
        {onRemove && (
          <button type="button" className="place-remove" onClick={onRemove} aria-label={`Remove ${area.name}`}>
            ×
          </button>
        )}
      </div>

      <div className="place-body">
        <h3 title={area.name}>{area.name}</h3>
        <div className="place-price">
          <strong>{usd(result.monthly)}</strong>
          <span>/mo, all in</span>
        </div>
        {c ? (
          <p className={`verdict-pill v-${c.verdict}`}>
            <span aria-hidden="true">{c.verdict === 'saves' ? '▼' : c.verdict === 'costs' ? '▲' : '≈'}</span>
            {c.verdict === 'saves' ? `Saves ${usd(c.deltaMonthly)}/mo` : c.verdict === 'costs' ? `${usd(c.deltaMonthly)}/mo more` : 'About the same'}
          </p>
        ) : (
          <p className="verdict-pill v-base">Your starting point</p>
        )}

        <dl className="stat-row">
          <div title={rentSource}>
            <dt><IconHome size={15} /> Rent{sizeLabel ? `, ${sizeLabel}` : ''}</dt>
            <dd>{usd(inp.rent)}</dd>
          </div>
          <div>
            <dt><IconTrain size={15} /> Commute</dt>
            <dd>{remote ? 'None' : `${inp.commuteMinutes} min`}</dd>
          </div>
          <div>
            <dt><IconLandmark size={15} /> City tax</dt>
            <dd>{CITY_TAX[inp.tax]}</dd>
          </div>
        </dl>

        {checks && checks.length > 0 && (
          <ul className="goal-chips-row" aria-label="Your goals">
            {checks.map((g) => (
              <li key={g.goal} className={g.ok ? 'ok' : 'miss'} title={g.label}>
                <span aria-hidden="true">{g.ok ? '✓' : '✕'}</span> {GOAL_SHORT[g.goal]}
                <span className="sr-only">: {g.label}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="place-foot">
        <button type="button" className="btn-ghost" onClick={onEdit}>
          Edit details{edited > 0 ? ` · ${edited} changed` : ''}
        </button>
        {inp.hasCar && <span className="car-note">Car included</span>}
      </div>
    </article>
  );
}

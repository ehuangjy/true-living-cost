import { AREA_BY_ID, LIVE_INFO } from '../../data/areas';
import { PHOTOS } from '../../data/photos';
import type { Comparison } from '../../engine/compare';
import type { Household, ScenarioResult } from '../../engine/types';
import type { GoalCheck } from '../../lib/profile';
import { usd } from '../../lib/format';
import { IconHome, IconLandmark, IconTrain } from '../site/Icons';
import { useBaseline } from '../../lib/baselineContext';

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
  /** Open this neighborhood's page. */
  onOpen: () => void;
}

const GOAL_SHORT = { save: 'Savings', space: 'Space', commute: 'Commute', safety: 'Safety', explore: 'Explore' } as const;
const CITY_TAX = { NYC: 'NYC', NY: 'None', YONKERS: 'Yonkers', NJ: 'None' } as const;

export function PlaceCard({ result, comparison: c, hh, isBest, checks, sizeLabel, onEdit, onRemove, onOpen }: Props) {
  const base = useBaseline();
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
        <button type="button" className="place-open" onClick={onOpen} aria-label={`See ${area.name}`}>
          {photo ? <img src={photo.src} alt={photo.alt} loading="lazy" decoding="async" /> : <div className="img-fallback" aria-hidden="true" />}
        </button>
        <span className={`place-tag${s.isCurrent ? ' is-now' : ''}`}>{s.isCurrent ? base.tag : isBest ? 'Best value' : area.region}</span>
        {onRemove && (
          <button type="button" className="place-remove" onClick={onRemove} aria-label={`Remove ${area.name}`}>
            ×
          </button>
        )}
      </div>

      <div className="place-body">
        <h3 title={area.name}>
          <button type="button" className="place-name" onClick={onOpen}>
            {area.name}
          </button>
        </h3>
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
          <p className="verdict-pill v-base">{base.short === 'now' ? 'Your starting point' : 'Compared from here'}</p>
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
        <button type="button" className="btn-ghost" onClick={onOpen}>
          See neighborhood
        </button>
        <button type="button" className="btn-ghost muted-ghost" onClick={onEdit}>
          Edit numbers{edited > 0 ? ` · ${edited}` : ''}
        </button>
      </div>
    </article>
  );
}

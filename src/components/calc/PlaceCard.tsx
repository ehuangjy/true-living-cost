import { AREA_BY_ID, LIVE_INFO } from '../../data/areas';
import { PHOTOS } from '../../data/photos';
import type { Comparison } from '../../engine/compare';
import type { Household, ScenarioResult } from '../../engine/types';
import type { GoalCheck } from '../../lib/profile';
import { usd } from '../../lib/format';
import { IconCar, IconHome, IconLandmark, IconTrain } from '../site/Icons';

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

const TAX_SHORT = { NYC: 'NYC income tax', NY: 'No city income tax', YONKERS: 'Yonkers surcharge', NJ: 'No NYC income tax' } as const;

export function PlaceCard({ result, comparison: c, hh, isBest, checks, sizeLabel, onEdit, onRemove }: Props) {
  const s = result.scenario;
  const area = AREA_BY_ID[s.areaId];
  const photo = PHOTOS[area.id];
  const inp = result.inputs;
  const rentIsLive = !('rent' in s.overrides) && !!LIVE_INFO[area.id]?.rent1br;
  const edited = Object.keys(s.overrides).length;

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

        {checks && checks.length > 0 && (
          <ul className="goal-checks" aria-label="Your goals">
            {checks.map((g) => (
              <li key={g.goal} className={g.ok ? 'ok' : 'miss'}>
                <span aria-hidden="true">{g.ok ? '✓' : '✕'}</span>
                {g.label}
              </li>
            ))}
          </ul>
        )}

        <ul className="place-facts">
          <li>
            <IconHome size={16} />
            <span>Rent {usd(inp.rent)}{sizeLabel ? ` · ${sizeLabel}` : ''}</span>
            {rentIsLive && <span className="mini-live" title="Live estimate from Zillow rent data">live</span>}
            {'rent' in s.overrides && <span className="mini-yours">yours</span>}
          </li>
          <li>
            <IconTrain size={16} />
            <span>{hh.workHub === 'REMOTE' ? 'No commute' : `${inp.commuteMinutes} min to work`}</span>
          </li>
          <li>
            <IconLandmark size={16} />
            <span>{TAX_SHORT[inp.tax]}</span>
          </li>
          {inp.hasCar && (
            <li>
              <IconCar size={16} />
              <span>Car included</span>
            </li>
          )}
        </ul>

        {c && c.drivers.length > 0 && <p className="place-why">{c.drivers.slice(0, 2).join(' · ')}</p>}
        {c && c.verdict === 'saves' && c.breakEvenMonths != null && (
          <p className="place-payback">
            {usd(-c.deltaMonthly * 12)} a year. Moving costs paid back {c.breakEvenMonths < 1 ? 'within a month' : `in ${Math.ceil(c.breakEvenMonths)} months`}.
          </p>
        )}
      </div>

      <div className="place-foot">
        <button type="button" className="btn-outline" onClick={onEdit}>
          Edit details{edited > 0 ? ` (${edited} changed)` : ''}
        </button>
      </div>
    </article>
  );
}

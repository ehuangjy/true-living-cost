import { AREA_BY_ID } from '../../data/areas';
import { PHOTOS } from '../../data/photos';
import type { Comparison } from '../../engine/compare';
import type { ScenarioResult } from '../../engine/types';
import type { GoalCheck } from '../../lib/profile';
import { usd } from '../../lib/format';

interface Props {
  best: Comparison | null;
  current: ScenarioResult;
  checks?: GoalCheck[];
  personalized: boolean;
  onWhy: () => void;
}

/** The answer, stated once and visually: the best option, or that staying put is cheapest. */
export function TopPick({ best, current, checks, personalized, onWhy }: Props) {
  const saves = best && best.verdict === 'saves';
  const areaId = saves ? best.result.scenario.areaId : current.scenario.areaId;
  const area = AREA_BY_ID[areaId];
  const photo = PHOTOS[areaId];
  const met = checks?.filter((c) => c.ok).length ?? 0;

  return (
    <aside className={`top-pick${saves ? '' : ' is-stay'}`} aria-label="Top pick">
      <div className="top-pick-media">
        {photo ? <img src={photo.src} alt={photo.alt} /> : <div className="img-fallback" aria-hidden="true" />}
      </div>
      <div className="top-pick-body">
        <span className="top-pick-label">{saves ? (personalized ? 'Top pick for you' : 'Best value') : 'Cheapest option'}</span>
        <strong className="top-pick-name">{saves ? area.name : `Stay in ${area.name}`}</strong>
        {saves ? (
          <>
            <span className="top-pick-figure">
              Save {usd(best.deltaMonthly)}
              <small>/mo</small>
            </span>
            <span className="top-pick-sub">
              {usd(best.deltaMonthly * 12)} a year{checks && checks.length > 0 ? ` · meets ${met} of ${checks.length} goal${checks.length > 1 ? 's' : ''}` : ''}
            </span>
          </>
        ) : (
          <span className="top-pick-sub">None of the places you’re comparing costs less once everything is counted.</span>
        )}
        {saves && (
          <button type="button" className="link-btn" onClick={onWhy}>
            See why it costs less
          </button>
        )}
      </div>
    </aside>
  );
}

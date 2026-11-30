import { AREAS, AREA_BY_ID, UNIT_LABEL, type UnitSize } from '../../data/areas';
import { HUBS, type HubId } from '../../data/hubs';
import { areaDefaults } from '../../engine/calculate';
import type { Household, Scenario } from '../../engine/types';
import { NumField } from '../NumField';
import { Popover } from './Popover';

interface Props {
  hh: Household;
  current: Scenario;
  onHousehold: (hh: Household) => void;
  onCurrent: (s: Scenario) => void;
}

const SHORT_HUB: Record<HubId, string> = { MID: 'Midtown', FIDI: 'FiDi', DTBK: 'Downtown Brooklyn', LIC: 'Long Island City', JC: 'Jersey City', NWK: 'Newark', REMOTE: 'From home' };
const k = (n: number) => (n >= 1000 ? `$${Math.round(n / 1000)}k` : `$${n}`);

/** The household settings, as a row of filter chips like a listings site. */
export function FilterBar({ hh, current, onHousehold, onCurrent }: Props) {
  const set = <K extends keyof Household>(key: K, v: Household[K]) => onHousehold({ ...hh, [key]: v });
  const area = AREA_BY_ID[current.areaId];
  const estRent = areaDefaults(area, hh, true).rent;
  const remote = hh.workHub === 'REMOTE';
  const regions = Array.from(new Set(AREAS.map((a) => a.region)));

  return (
    <div className="filter-bar" role="group" aria-label="Your situation">
      <Popover label="Live in" summary={area.name}>
        <div className="field">
          <label htmlFor="fb-area"><span>Neighborhood</span></label>
          <select id="fb-area" value={current.areaId} onChange={(e) => onCurrent({ ...current, areaId: e.target.value, overrides: {} })}>
            {regions.map((r) => (
              <optgroup key={r} label={r}>
                {AREAS.filter((a) => a.region === r).map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
        <NumField
          label="Your rent"
          prefix="$"
          suffix="/mo"
          step={25}
          hint={`Leave as is to use our estimate (${`$${estRent.toLocaleString('en-US')}`})`}
          value={current.overrides.rent ?? estRent}
          overridden={current.overrides.rent != null}
          defaultValue={estRent}
          onReset={() => {
            const next = { ...current.overrides };
            delete next.rent;
            onCurrent({ ...current, overrides: next });
          }}
          onChange={(v) => {
            const next = { ...current.overrides };
            if (v === estRent) delete next.rent;
            else next.rent = v;
            onCurrent({ ...current, overrides: next });
          }}
        />
      </Popover>

      <Popover label="Work" summary={remote ? 'From home' : `${SHORT_HUB[hh.workHub]}, ${hh.officeDaysPerWeek} days`}>
        <div className="field">
          <label htmlFor="fb-hub"><span>Where</span></label>
          <select id="fb-hub" value={hh.workHub} onChange={(e) => set('workHub', e.target.value as HubId)}>
            {Object.values(HUBS).map((h) => (
              <option key={h.id} value={h.id}>{h.id === 'REMOTE' ? 'I work from home' : h.name}</option>
            ))}
          </select>
        </div>
        {!remote && <NumField label="Days in the office each week" min={0} max={7} value={hh.officeDaysPerWeek} onChange={(v) => set('officeDaysPerWeek', v)} />}
      </Popover>

      <Popover label="Income" summary={`${k(hh.income)}, ${hh.filing === 'single' ? 'single' : 'married'}`}>
        <NumField label="Household income per year" prefix="$" step={5000} value={hh.income} onChange={(v) => set('income', v)} hint="Used for state and city income tax" />
        <div className="field">
          <label htmlFor="fb-filing"><span>Tax filing</span></label>
          <select id="fb-filing" value={hh.filing} onChange={(e) => set('filing', e.target.value as Household['filing'])}>
            <option value="single">Single</option>
            <option value="married">Married, filing jointly</option>
          </select>
        </div>
      </Popover>

      <Popover label="Size" summary={UNIT_LABEL[hh.unitSize]}>
        <div className="radio-list" role="radiogroup" aria-label="Apartment size">
          {(Object.keys(UNIT_LABEL) as UnitSize[]).map((u) => (
            <label key={u} className="radio-row">
              <input type="radio" name="fb-unit" checked={hh.unitSize === u} onChange={() => set('unitSize', u)} />
              {UNIT_LABEL[u]}
            </label>
          ))}
        </div>
      </Popover>

      <Popover label="Car" summary={hh.hasCar ? (hh.driveToWork && !remote ? 'Yes, drive to work' : 'Yes') : 'No'}>
        <label className="switch-row">
          <input type="checkbox" role="switch" checked={hh.hasCar} onChange={(e) => set('hasCar', e.target.checked)} />
          <span>
            <strong>I have a car now</strong>
            <small>Suburbs where most people drive add one automatically.</small>
          </span>
        </label>
        {!remote && (
          <label className="switch-row">
            <input type="checkbox" role="switch" checked={hh.driveToWork} onChange={(e) => set('driveToWork', e.target.checked)} />
            <span>
              <strong>Drive to work when I have a car</strong>
              <small>Adds tolls, congestion pricing and parking near work.</small>
            </span>
          </label>
        )}
        <NumField label="Car payment" prefix="$" suffix="/mo" step={25} value={hh.carPayment} onChange={(v) => set('carPayment', v)} />
        <NumField label="Gas, upkeep and registration" prefix="$" suffix="/mo" step={10} value={hh.carRunning} onChange={(v) => set('carRunning', v)} />
      </Popover>

      <Popover label="More" summary="Budget, time" align="right">
        <NumField label="Groceries, household and dining" prefix="$" suffix="/mo" step={50} value={hh.everydaySpend} onChange={(v) => set('everydaySpend', v)} hint="At typical NYC prices" />
        <NumField label="Other transit rides per week" value={hh.otherTripsPerWeek} onChange={(v) => set('otherTripsPerWeek', v)} hint="Errands and nights out" />
        <NumField label="Years you plan to stay" min={1} max={10} value={hh.yearsStaying} onChange={(v) => set('yearsStaying', Math.max(1, v))} hint="Moving costs are spread over this time" />
        <NumField label="What an hour of your time is worth" prefix="$" suffix="/hr" step={5} value={hh.valueOfTime} onChange={(v) => set('valueOfTime', v)} />
        <label className="switch-row">
          <input type="checkbox" role="switch" checked={hh.countTimeAsMoney} onChange={(e) => set('countTimeAsMoney', e.target.checked)} />
          <span>
            <strong>Count commute time as money</strong>
            <small>Adds your commute hours to each total at the rate above.</small>
          </span>
        </label>
      </Popover>
    </div>
  );
}

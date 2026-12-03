import { AREAS, AREA_BY_ID, UNIT_LABEL, type UnitSize } from '../../data/areas';
import { HUBS, type HubId } from '../../data/hubs';
import { areaDefaults } from '../../engine/calculate';
import type { Household, Scenario } from '../../engine/types';
import { NumField } from '../NumField';
import { GOAL_LABEL, type Goal, type Profile } from '../../lib/profile';
import { Popover } from './Popover';

interface Props {
  hh: Household;
  current: Scenario;
  onHousehold: (hh: Household) => void;
  onCurrent: (s: Scenario) => void;
  profile?: Profile;
  onProfile: (p: Profile) => void;
  /** Replace the compared places with ones that fit the goals. */
  onSuggest: () => void;
}

const SHORT_HUB: Record<HubId, string> = { MID: 'Midtown', FIDI: 'FiDi', DTBK: 'Downtown Brooklyn', LIC: 'Long Island City', JC: 'Jersey City', NWK: 'Newark', REMOTE: 'From home' };
const STAYS = [
  { value: 0.25, label: '3 months' },
  { value: 0.5, label: '6 months' },
  { value: 1, label: '1 year' },
  { value: 2, label: '2 years' },
  { value: 3, label: '3 years' },
  { value: 5, label: '5 years' },
];
const SIZE_SHORT: Record<UnitSize, string> = { room: 'Shared room', studio: 'Studio', '1br': '1 bedroom', '2br': '2 bedrooms', '3br': '3 bedrooms' };
const k = (n: number) => (n >= 1000 ? `$${Math.round(n / 1000)}k` : `$${n}`);

/** The household settings, as a row of filter chips like a listings site. */
export function FilterBar({ hh, current, onHousehold, onCurrent, profile, onProfile, onSuggest }: Props) {
  const set = <K extends keyof Household>(key: K, v: Household[K]) => onHousehold({ ...hh, [key]: v });
  const newcomer = profile?.mode === 'newcomer';
  const area = AREA_BY_ID[current.areaId];
  const estRent = areaDefaults(area, hh, true, current.unitSize ?? hh.unitSize).rent;
  const remote = hh.workHub === 'REMOTE';
  const regions = Array.from(new Set(AREAS.map((a) => a.region)));

  const prof: Profile = profile ?? { goals: [], who: 'solo', saveTarget: null, maxCommute: null, currentBedrooms: current.unitSize ?? hh.unitSize, wantBedrooms: hh.unitSize, incomeGiven: true };
  const toggleGoal = (g: Goal) => {
    const on = prof.goals.includes(g);
    const goals = on ? prof.goals.filter((x) => x !== g) : [...prof.goals.filter((x) => (g === 'explore' ? false : x !== 'explore')), g];
    onProfile({ ...prof, goals });
  };

  return (
    <div className="filter-bar" role="group" aria-label="Your situation">
      <Popover label="Goals" summary={prof.goals.length ? `${GOAL_LABEL[prof.goals[0]]}${prof.goals.length > 1 ? ` +${prof.goals.length - 1}` : ''}` : 'Not set'}>
        <div className="check-list" role="group" aria-label="What you want from a move">
          {(Object.keys(GOAL_LABEL) as Goal[]).map((g) => (
            <label key={g} className="radio-row">
              <input type="checkbox" checked={prof.goals.includes(g)} onChange={() => toggleGoal(g)} />
              {GOAL_LABEL[g]}
            </label>
          ))}
        </div>
        {prof.goals.includes('save') && (
          <NumField
            label="Save at least"
            prefix="$"
            suffix="/mo"
            step={50}
            hint="Leave at 0 if any saving helps"
            value={prof.saveTarget ?? 0}
            onChange={(v) => onProfile({ ...prof, saveTarget: v > 0 ? v : null })}
          />
        )}
        {prof.goals.includes('commute') && hh.workHub !== 'REMOTE' && (
          <NumField
            label="Longest commute you’d accept"
            suffix="min"
            step={5}
            hint="One way. Leave at 0 for no limit"
            value={prof.maxCommute ?? 0}
            onChange={(v) => onProfile({ ...prof, maxCommute: v > 0 ? v : null })}
          />
        )}
        <button type="button" className="btn-outline" disabled={prof.goals.length === 0} onClick={onSuggest}>
          Suggest places for these goals
        </button>
      </Popover>

      <Popover label={newcomer ? 'Start' : 'Live in'} summary={area.name}>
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
          label={newcomer ? 'Rent there' : 'Your rent'}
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

      <Popover label={profile?.reason === 'internship' ? 'Pay' : 'Income'} summary={profile?.reason === 'internship' ? `$${+(hh.income / 12000).toFixed(1)}k/mo` : `${k(hh.income)}, ${hh.filing === 'single' ? 'single' : 'married'}`}>
        <NumField label="Household income per year" prefix="$" step={5000} value={hh.income} onChange={(v) => set('income', v)} hint="Used for state and city income tax" />
        <div className="field">
          <label htmlFor="fb-filing"><span>Tax filing</span></label>
          <select id="fb-filing" value={hh.filing} onChange={(e) => set('filing', e.target.value as Household['filing'])}>
            <option value="single">Single</option>
            <option value="married">Married, filing jointly</option>
          </select>
        </div>
      </Popover>

      <Popover label="Size" summary={current.unitSize && current.unitSize !== hh.unitSize ? `${SIZE_SHORT[current.unitSize]} → ${SIZE_SHORT[hh.unitSize]}` : SIZE_SHORT[hh.unitSize]}>
        {current.unitSize && current.unitSize !== hh.unitSize && <p className="popover-note">Your current home is a {UNIT_LABEL[current.unitSize].toLowerCase()}. Places you compare are priced at the size you pick here.</p>}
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

      <Popover label="More" summary="" align="right">
        <NumField label="Groceries, household and dining" prefix="$" suffix="/mo" step={50} value={hh.everydaySpend} onChange={(v) => set('everydaySpend', v)} hint="At typical NYC prices" />
        <NumField label="Other transit rides per week" value={hh.otherTripsPerWeek} onChange={(v) => set('otherTripsPerWeek', v)} hint="Errands and nights out" />
        <div className="field">
          <label htmlFor="fb-stay"><span>How long you’ll stay</span></label>
          <select id="fb-stay" value={hh.yearsStaying} onChange={(e) => set('yearsStaying', Number(e.target.value))}>
            {STAYS.concat(STAYS.some((x) => x.value === hh.yearsStaying) ? [] : [{ value: hh.yearsStaying, label: `${hh.yearsStaying} years` }]).map((x) => (
              <option key={x.value} value={x.value}>{x.label}</option>
            ))}
          </select>
          <small className="hint">Moving costs are spread over this time. Under 6 months, income tax is left out.</small>
        </div>
        <NumField label="Nights out a month" min={0} max={31} value={hh.nightsOutPerMonth ?? 0} onChange={(v) => set('nightsOutPerMonth', v)} hint="Adds the trip in and the ride home after midnight" />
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

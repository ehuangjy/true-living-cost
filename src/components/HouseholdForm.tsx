import { HUBS, type HubId } from '../data/hubs';
import { UNIT_LABEL, type UnitSize } from '../data/areas';
import type { Household } from '../engine/types';
import { NumField } from './NumField';

interface Props {
  hh: Household;
  onChange: (hh: Household) => void;
}

export function HouseholdForm({ hh, onChange }: Props) {
  const set = <K extends keyof Household>(k: K, v: Household[K]) => onChange({ ...hh, [k]: v });
  const remote = hh.workHub === 'REMOTE';

  return (
    <section className="side-section" aria-labelledby="hh-title">
      <h2 id="hh-title">About you</h2>
      <p className="side-sub">Applies to every place you compare.</p>

      <div className="side-fields">
        <NumField label="Household income" suffix="/yr" prefix="$" step={5000} value={hh.income} onChange={(v) => set('income', v)} />
        <div className="field">
          <label htmlFor="filing"><span>Tax filing</span></label>
          <select id="filing" value={hh.filing} onChange={(e) => set('filing', e.target.value as Household['filing'])}>
            <option value="single">Single</option>
            <option value="married">Married, jointly</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="hub"><span>Where you work</span></label>
          <select id="hub" value={hh.workHub} onChange={(e) => set('workHub', e.target.value as HubId)}>
            {Object.values(HUBS).map((h) => (
              <option key={h.id} value={h.id}>{h.name}</option>
            ))}
          </select>
        </div>
        {!remote && <NumField label="Office days / week" min={0} max={7} value={hh.officeDaysPerWeek} onChange={(v) => set('officeDaysPerWeek', v)} />}
        <div className="field">
          <label htmlFor="unit"><span>Apartment size</span></label>
          <select id="unit" value={hh.unitSize} onChange={(e) => set('unitSize', e.target.value as UnitSize)}>
            {(Object.keys(UNIT_LABEL) as UnitSize[]).map((u) => (
              <option key={u} value={u}>{UNIT_LABEL[u]}</option>
            ))}
          </select>
        </div>
        <NumField label="Other transit rides / week" hint="Errands, nights out" value={hh.otherTripsPerWeek} onChange={(v) => set('otherTripsPerWeek', v)} />
        <NumField label="Groceries, household, dining" prefix="$" suffix="/mo" step={50} hint="At typical NYC prices" value={hh.everydaySpend} onChange={(v) => set('everydaySpend', v)} />
        <NumField label="Years you'll stay" min={1} max={10} value={hh.yearsStaying} onChange={(v) => set('yearsStaying', Math.max(1, v))} hint="Spreads out moving costs" />
      </div>

      <h3 className="side-h3">Car</h3>
      <label className="check">
        <input type="checkbox" checked={hh.hasCar} onChange={(e) => set('hasCar', e.target.checked)} />
        I have a car now
      </label>
      <p className="side-note">Each place can override this, e.g. suburbs where you'd need one.</p>
      {!remote && (
        <label className="check">
          <input type="checkbox" checked={hh.driveToWork} onChange={(e) => set('driveToWork', e.target.checked)} />
          Drive to work when I have a car
        </label>
      )}
      <div className="side-fields">
        <NumField label="Car payment" prefix="$" suffix="/mo" step={25} value={hh.carPayment} onChange={(v) => set('carPayment', v)} />
        <NumField label="Gas, upkeep, registration" prefix="$" suffix="/mo" step={10} value={hh.carRunning} onChange={(v) => set('carRunning', v)} />
      </div>

      <h3 className="side-h3">Your time</h3>
      <div className="side-fields">
        <NumField label="An hour of your time is worth" prefix="$" suffix="/hr" step={5} value={hh.valueOfTime} onChange={(v) => set('valueOfTime', v)} />
      </div>
      <label className="check">
        <input type="checkbox" checked={hh.countTimeAsMoney} onChange={(e) => set('countTimeAsMoney', e.target.checked)} />
        Count commute time as money
      </label>
    </section>
  );
}

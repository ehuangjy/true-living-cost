import { AREAS, AREA_BY_ID, LIVE_INFO } from '../../data/areas';
import { areaDefaults } from '../../engine/calculate';
import type { Household, Scenario, ScenarioInputs, ScenarioResult } from '../../engine/types';
import { usd } from '../../lib/format';
import { NumField } from '../NumField';
import { LiveBadge } from '../LiveBadge';

interface Props {
  scenario: Scenario;
  result: ScenarioResult;
  hh: Household;
  onChange: (s: Scenario) => void;
}

type NumKey = { [K in keyof ScenarioInputs]: ScenarioInputs[K] extends number ? K : never }[keyof ScenarioInputs];

interface FieldDef {
  key: NumKey;
  label: string;
  prefix?: string;
  suffix?: string;
  step?: number;
  hint?: string;
  show?: (hh: Household, s: Scenario, inp: ScenarioInputs) => boolean;
  /** Display scale (e.g. 100 for percentages). */
  scale?: number;
}

const commuting = (hh: Household) => hh.workHub !== 'REMOTE';
const byTransit = (hh: Household, inp: ScenarioInputs) => commuting(hh) && !(inp.hasCar && hh.driveToWork);

const GROUPS: { title: string; fields: FieldDef[] }[] = [
  {
    title: 'Home',
    fields: [
      { key: 'rent', label: 'Rent', prefix: '$', suffix: '/mo', step: 25 },
      { key: 'utilities', label: 'Utilities and internet', prefix: '$', suffix: '/mo', step: 10 },
      { key: 'laundry', label: 'Laundry', prefix: '$', suffix: '/mo', step: 5, hint: 'About $0 with a washer in the unit' },
      { key: 'renterInsurance', label: 'Renters insurance', prefix: '$', suffix: '/mo' },
    ],
  },
  {
    title: 'Getting around',
    fields: [
      { key: 'commuteMinutes', label: 'Commute, one way', suffix: 'min', step: 5, show: commuting },
      { key: 'oneWayFare', label: 'Fare, one way', prefix: '$', step: 0.25, show: (hh, _s, inp) => byTransit(hh, inp) },
      { key: 'passMonthly', label: 'Monthly pass', prefix: '$', step: 5, show: (hh, s, inp) => byTransit(hh, inp) && !inp.omny && (inp.passMonthly > 0 || 'passMonthly' in s.overrides) },
      { key: 'carInsurance', label: 'Car insurance', prefix: '$', suffix: '/mo', step: 10, show: (_h, _s, inp) => inp.hasCar },
      { key: 'parking', label: 'Parking at home', prefix: '$', suffix: '/mo', step: 25, show: (_h, _s, inp) => inp.hasCar, hint: '$0 if you park on the street' },
      { key: 'driveToll', label: 'Tolls per workday', prefix: '$', step: 0.5, show: (hh, _s, inp) => inp.hasCar && hh.driveToWork && commuting(hh) },
    ],
  },
  {
    title: 'Moving',
    fields: [
      { key: 'movingCost', label: 'Movers and supplies', prefix: '$', step: 100, show: (_h, s) => !s.isCurrent },
      { key: 'brokerFee', label: 'Broker and application fees', prefix: '$', step: 100, show: (_h, s) => !s.isCurrent },
    ],
  },
  {
    title: 'Neighborhood',
    fields: [
      { key: 'crimeIndex', label: 'Crime level', suffix: 'NYC avg 100', step: 5 },
      { key: 'securityExtras', label: 'Safety extras', prefix: '$', suffix: '/mo', step: 5, hint: 'Night rideshares, locks, cameras' },
      { key: 'priceIndex', label: 'Everyday price level', suffix: 'NYC 100', step: 1 },
      { key: 'salesTax', label: 'Sales tax', suffix: '%', step: 0.125, scale: 100 },
    ],
  },
];

function yoyText(yoy: number | null | undefined) {
  if (yoy == null) return undefined;
  return `Rents ${yoy >= 0 ? 'up' : 'down'} ${Math.abs(yoy * 100).toFixed(1)}% vs a year earlier`;
}

export function PlaceEditor({ scenario, result, hh, onChange }: Props) {
  const area = AREA_BY_ID[scenario.areaId];
  const defaults = areaDefaults(area, hh, scenario.isCurrent, scenario.unitSize ?? hh.unitSize);
  const inp = result.inputs;
  const live = LIVE_INFO[area.id];

  const setField = (k: NumKey, v: number) => {
    const next = { ...scenario.overrides } as Record<string, unknown>;
    if (Math.abs(v - (defaults[k] as number)) < 1e-9) delete next[k];
    else next[k] = v;
    onChange({ ...scenario, overrides: next as Partial<ScenarioInputs> });
  };
  const reset = (k: keyof ScenarioInputs) => {
    const next = { ...scenario.overrides };
    delete next[k];
    onChange({ ...scenario, overrides: next });
  };
  const setCar = (v: boolean) => {
    const next = { ...scenario.overrides };
    if (v === defaults.hasCar) delete next.hasCar;
    else next.hasCar = v;
    onChange({ ...scenario, overrides: next });
  };

  const renderField = (f: FieldDef) => {
    if (f.show && !f.show(hh, scenario, inp)) return null;
    const scale = f.scale ?? 1;
    const overridden = f.key in scenario.overrides;
    const badge = overridden
      ? undefined
      : f.key === 'rent' && live?.rent1br
        ? <LiveBadge live={live.rent1br} format={usd} extra={yoyText(live.rentYoY)} />
        : f.key === 'crimeIndex' && live?.crimeIndex
          ? <LiveBadge live={live.crimeIndex} format={(n) => String(n)} />
          : undefined;
    return (
      <NumField
        key={f.key}
        label={f.label}
        prefix={f.prefix}
        suffix={f.suffix}
        step={f.step}
        hint={f.hint}
        value={+((inp[f.key] as number) * scale).toFixed(4)}
        onChange={(v) => setField(f.key, v / scale)}
        overridden={overridden}
        onReset={() => reset(f.key)}
        defaultValue={+((defaults[f.key] as number) * scale).toFixed(3)}
        badge={badge}
      />
    );
  };

  const edited = Object.keys(scenario.overrides).length;

  return (
    <div className="place-editor">
      <div className="field">
        <label htmlFor={`area-${scenario.id}`}><span>Neighborhood</span></label>
        <select id={`area-${scenario.id}`} value={scenario.areaId} onChange={(e) => onChange({ ...scenario, areaId: e.target.value, overrides: {} })}>
          {Array.from(new Set(AREAS.map((a) => a.region))).map((region) => (
            <optgroup key={region} label={region}>
              {AREAS.filter((a) => a.region === region).map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>

      <label className={`switch-row${'hasCar' in scenario.overrides ? ' is-overridden' : ''}`}>
        <input type="checkbox" role="switch" checked={inp.hasCar} onChange={(e) => setCar(e.target.checked)} />
        <span>
          <strong>Keep a car here</strong>
          <small>{area.carNeeded ? 'Most households here have one.' : 'Adds payment, insurance, gas and parking.'}</small>
        </span>
      </label>

      {GROUPS.map((g) => {
        const fields = g.fields.map(renderField).filter(Boolean);
        if (fields.length === 0) return null;
        return (
          <fieldset key={g.title} className="editor-group">
            <legend>{g.title}</legend>
            <div className="editor-fields">{fields}</div>
          </fieldset>
        );
      })}

      <p className="editor-note">
        {edited > 0
          ? `${edited} number${edited > 1 ? 's' : ''} changed from our estimates. Changed fields are highlighted; use “reset” to go back.`
          : 'All numbers are our estimates for this neighborhood. Type over any of them with a real listing or quote.'}
      </p>
    </div>
  );
}

import { AREAS, AREA_BY_ID, LIVE_INFO } from '../data/areas';
import { areaDefaults } from '../engine/calculate';
import type { Household, Scenario, ScenarioInputs, ScenarioResult } from '../engine/types';
import { usd } from '../lib/format';
import { NumField } from './NumField';
import { LiveBadge } from './LiveBadge';

interface Props {
  scenario: Scenario;
  result: ScenarioResult;
  hh: Household;
  onChange: (s: Scenario) => void;
  onRemove?: () => void;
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

const MAIN_FIELDS: FieldDef[] = [
  { key: 'rent', label: 'Rent', prefix: '$', suffix: '/mo', step: 25 },
  { key: 'utilities', label: 'Utilities', prefix: '$', suffix: '/mo', step: 10 },
  { key: 'commuteMinutes', label: 'Commute (one way)', suffix: 'min', step: 5, show: (hh) => hh.workHub !== 'REMOTE' },
  { key: 'oneWayFare', label: 'Fare (one way)', prefix: '$', step: 0.25, show: (hh, _s, inp) => hh.workHub !== 'REMOTE' && !(inp.hasCar && hh.driveToWork) },
  { key: 'passMonthly', label: 'Monthly pass', prefix: '$', step: 5, show: (hh, s, inp) => hh.workHub !== 'REMOTE' && !(inp.hasCar && hh.driveToWork) && !inp.omny && (inp.passMonthly > 0 || 'passMonthly' in s.overrides) },
  { key: 'carInsurance', label: 'Car insurance', prefix: '$', suffix: '/mo', step: 10, show: (_h, _s, inp) => inp.hasCar },
  { key: 'parking', label: 'Home parking', prefix: '$', suffix: '/mo', step: 25, show: (_h, _s, inp) => inp.hasCar, hint: '0 if street parking' },
  { key: 'driveToll', label: 'Tolls per workday', prefix: '$', step: 0.5, show: (hh, _s, inp) => inp.hasCar && hh.driveToWork && hh.workHub !== 'REMOTE' },
  { key: 'movingCost', label: 'Moving cost', prefix: '$', step: 100, show: (_h, s) => !s.isCurrent },
  { key: 'brokerFee', label: 'Broker & app fees', prefix: '$', step: 100, show: (_h, s) => !s.isCurrent },
];

const MORE_FIELDS: FieldDef[] = [
  { key: 'laundry', label: 'Laundry', prefix: '$', suffix: '/mo', step: 5, hint: '≈0 with in-unit W/D' },
  { key: 'renterInsurance', label: 'Renters insurance', prefix: '$', suffix: '/mo' },
  { key: 'crimeIndex', label: 'Crime level', suffix: 'NYC avg = 100', step: 5 },
  { key: 'securityExtras', label: 'Safety extras', prefix: '$', suffix: '/mo', step: 5, hint: 'Night rideshares, locks, cameras' },
  { key: 'priceIndex', label: 'Everyday price level', suffix: 'NYC = 100', step: 1 },
  { key: 'salesTax', label: 'Sales tax', suffix: '%', step: 0.125, scale: 100 },
];

const TAX_LABEL = { NYC: 'NYC resident (state + city tax)', NY: 'NY State resident', YONKERS: 'Yonkers resident (with surcharge)', NJ: 'New Jersey resident' } as const;

function yoyText(yoy: number | null | undefined) {
  if (yoy == null) return undefined;
  return `Rents ${yoy >= 0 ? 'up' : 'down'} ${Math.abs(yoy * 100).toFixed(1)}% vs a year earlier`;
}

function safetyLabel(i: number) {
  if (i <= 60) return 'Lower crime than NYC average';
  if (i <= 90) return 'Around or below NYC average';
  if (i <= 115) return 'Around NYC average';
  return 'Higher crime than NYC average';
}

export function ScenarioCard({ scenario, result, hh, onChange, onRemove }: Props) {
  const area = AREA_BY_ID[scenario.areaId];
  const defaults = areaDefaults(area, hh, scenario.isCurrent);
  const inp = result.inputs;
  const overrideCount = Object.keys(scenario.overrides).length;

  const setField = (k: NumKey, v: number) => {
    const next = { ...scenario.overrides } as Record<string, unknown>;
    if (Math.abs(v - (defaults[k] as number)) < 1e-9) delete next[k];
    else next[k] = v;
    onChange({ ...scenario, overrides: next as Partial<ScenarioInputs> });
  };
  const setCar = (v: boolean) => {
    const next = { ...scenario.overrides };
    if (v === defaults.hasCar) delete next.hasCar;
    else next.hasCar = v;
    onChange({ ...scenario, overrides: next });
  };
  const reset = (k: NumKey) => {
    const next = { ...scenario.overrides };
    delete next[k];
    onChange({ ...scenario, overrides: next });
  };

  const renderField = (f: FieldDef) => {
    if (f.show && !f.show(hh, scenario, inp)) return null;
    const scale = f.scale ?? 1;
    const overridden = f.key in scenario.overrides;
    const liveInfo = LIVE_INFO[area.id];
    const badge =
      overridden ? undefined
      : f.key === 'rent' && liveInfo?.rent1br ? <LiveBadge live={liveInfo.rent1br} format={usd} extra={yoyText(liveInfo.rentYoY)} />
      : f.key === 'crimeIndex' && liveInfo?.crimeIndex ? <LiveBadge live={liveInfo.crimeIndex} format={(n) => String(n)} />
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

  return (
    <article className={`scenario${scenario.isCurrent ? ' is-current' : ''}`}>
      <header className="scenario-head">
        <span className="tag">{scenario.isCurrent ? 'Where you live now' : 'Option'}</span>
        {onRemove && (
          <button type="button" className="icon-btn" onClick={onRemove} aria-label={`Remove ${area.name}`}>
            ×
          </button>
        )}
      </header>
      <select
        className="area-select"
        aria-label="Neighborhood"
        value={scenario.areaId}
        onChange={(e) => onChange({ ...scenario, areaId: e.target.value, overrides: {} })}
      >
        {Array.from(new Set(AREAS.map((a) => a.region))).map((region) => (
          <optgroup key={region} label={region}>
            {AREAS.filter((a) => a.region === region).map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </optgroup>
        ))}
      </select>
      <div className="scenario-total">
        <span className="big">{usd(result.monthly)}</span>
        <span className="muted">/mo, all in</span>
      </div>
      <p className="meta">
        {TAX_LABEL[inp.tax]} · {safetyLabel(inp.crimeIndex)}
        {area.note ? <> · {area.note}</> : null}
      </p>

      <label className={`check car-toggle${'hasCar' in scenario.overrides ? ' is-overridden' : ''}`}>
        <input type="checkbox" checked={inp.hasCar} onChange={(e) => setCar(e.target.checked)} />
        <span>
          Keep a car here
          {area.carNeeded && !('hasCar' in scenario.overrides) && <small className="muted"> · most households here do</small>}
          {'hasCar' in scenario.overrides && (
            <button type="button" className="reset" onClick={() => setCar(defaults.hasCar)}>
              reset
            </button>
          )}
        </span>
      </label>
      <div className="scenario-fields">{MAIN_FIELDS.map(renderField)}</div>
      <details className="more">
        <summary>Safety, prices & more{overrideCount > 0 ? ` · ${overrideCount} edited` : ''}</summary>
        <div className="scenario-fields">{MORE_FIELDS.map(renderField)}</div>
      </details>
    </article>
  );
}

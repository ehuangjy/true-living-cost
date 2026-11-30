import { useEffect, useId, useState, type ReactNode } from 'react';

interface Props {
  label: string;
  value: number;
  onChange: (n: number) => void;
  prefix?: string;
  suffix?: string;
  step?: number;
  min?: number;
  max?: number;
  hint?: string;
  /** Shows a "changed" marker and a reset action. */
  overridden?: boolean;
  onReset?: () => void;
  defaultValue?: number;
  /** Shown after the label, e.g. a live-data tag. */
  badge?: ReactNode;
}

/** Number input that tolerates partial typing ("", "12.") and commits valid numbers. */
export function NumField({ label, value, onChange, prefix, suffix, step = 1, min = 0, max, hint, overridden, onReset, defaultValue, badge }: Props) {
  const id = useId();
  const [draft, setDraft] = useState(String(value));
  useEffect(() => {
    if (Number(draft) !== value) setDraft(String(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <div className={`field${overridden ? ' is-overridden' : ''}`}>
      <label htmlFor={id}>
        <span className="label-text">
          {label}
          {badge}
        </span>
        {overridden && onReset && (
          <button type="button" className="reset" onClick={onReset} title={`Reset to estimate (${defaultValue})`}>
            reset
          </button>
        )}
      </label>
      <div className="input-wrap">
        {prefix && <span className="affix">{prefix}</span>}
        <input
          id={id}
          type="number"
          inputMode="decimal"
          step={step}
          min={min}
          max={max}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            const n = Number(e.target.value);
            if (e.target.value.trim() !== '' && Number.isFinite(n)) onChange(Math.max(min, max != null ? Math.min(max, n) : n));
          }}
          onBlur={() => setDraft(String(value))}
        />
        {suffix && <span className="affix">{suffix}</span>}
      </div>
      {hint && <small className="hint">{hint}</small>}
    </div>
  );
}

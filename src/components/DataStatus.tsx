import { LIVE_SNAPSHOT } from '../data/live';

const fmt = (iso: string | null | undefined, opts: Intl.DateTimeFormatOptions) =>
  iso ? new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso).toLocaleDateString('en-US', { ...opts, timeZone: 'UTC' }) : '—';

/** Header readout of which numbers are live and how fresh they are. */
export function DataStatus() {
  const snap = LIVE_SNAPSHOT;
  if (!snap) return <p className="data-status off">Using built-in estimates (no live data snapshot)</p>;
  const { rent, crime } = snap.sources;
  return (
    <p className="data-status" title={`Snapshot refreshed ${fmt(snap.generatedAt, { dateStyle: 'medium' })}. Sources: ${rent.name}; ${crime.name}.`}>
      <span className="dot" aria-hidden="true" />
      <span>
        <strong>Live data</strong> · Rents: Zillow, {fmt(rent.asOf, { month: 'short', year: 'numeric' })}
        {!rent.ok && ' (refresh failed, older data)'} · NYC crime: NYPD, Jan–{fmt(crime.asOf, { month: 'short', year: 'numeric' })}
        {!crime.ok && ' (refresh failed, older data)'}
      </span>
    </p>
  );
}

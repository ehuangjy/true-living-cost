import type { LiveValue } from '../data/live';

interface Props {
  live: LiveValue;
  format: (n: number) => string;
  extra?: string;
}

/** Small "live" tag; hover/focus shows where the number came from and what the estimate was. */
export function LiveBadge({ live, format, extra }: Props) {
  const tip = [`${live.source}, ${live.asOf}`, live.detail, extra, `Built-in estimate was ${format(live.preset)}`].filter(Boolean).join('\n');
  return (
    <span className="live-badge" title={tip} tabIndex={0} aria-label={`Live data. ${tip}`}>
      live
    </span>
  );
}

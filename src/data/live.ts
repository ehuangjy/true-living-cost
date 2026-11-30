/**
 * Turns the raw snapshot in live-data.json (written by scripts/fetch-live-data.ts)
 * into model inputs, and records where every live number came from.
 */
import type { Area } from './areas';
import raw from './live-data.json';

/** Zillow's index covers all unit sizes; a typical 1-bedroom is taken as this share of it. */
export const RENT_1BR_SHARE = 0.86;
export const CRIME_RADIUS_KM = 1;

export interface LiveSnapshot {
  generatedAt: string;
  sources: Record<'rent' | 'crime', { name: string; url: string; asOf: string | null; fetchedAt: string | null; ok: boolean; error?: string }>;
  areas: Record<string, { zori?: number; zoriYoY?: number | null; zipsUsed?: string[]; felonies1km?: number }>;
}

export interface LiveValue {
  value: number;
  preset: number;
  source: string;
  asOf: string;
  detail: string;
}

export interface AreaLiveInfo {
  rent1br?: LiveValue;
  crimeIndex?: LiveValue;
  rentYoY?: number | null;
}

const round5 = (n: number) => Math.round(n / 5) * 5;
const monthYear = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });

/**
 * Apply a snapshot to preset areas. Returns new area objects (presets untouched) plus provenance.
 *
 * Rent: 1BR = Zillow typical rent (all sizes, averaged over the area's ZIPs) × RENT_1BR_SHARE.
 * Crime (NYC only): felonies reported within 1 km, relative to the average of the NYC areas here,
 *   square-root compressed (busy commercial blocks log incidents against visitors, not just residents),
 *   then put on the same scale as the built-in estimates so NYC and NJ/Westchester stay comparable.
 */
export function applyLive(presets: Area[], snap: LiveSnapshot | null): { areas: Area[]; info: Record<string, AreaLiveInfo> } {
  const info: Record<string, AreaLiveInfo> = {};
  if (!snap) return { areas: presets, info };

  const rentSrc = snap.sources.rent;
  const crimeSrc = snap.sources.crime;
  const counted = presets.filter((a) => snap.areas[a.id]?.felonies1km != null);
  const meanCount = counted.reduce((s, a) => s + snap.areas[a.id].felonies1km!, 0) / (counted.length || 1);
  const meanPreset = counted.reduce((s, a) => s + a.crimeIndex, 0) / (counted.length || 1);

  const areas = presets.map((a) => {
    const live = snap.areas[a.id];
    if (!live) return a;
    const next = { ...a };
    const i: AreaLiveInfo = {};

    if (live.zori && rentSrc.asOf) {
      next.rent1br = round5(live.zori * RENT_1BR_SHARE);
      i.rentYoY = live.zoriYoY ?? null;
      i.rent1br = {
        value: next.rent1br,
        preset: a.rent1br,
        source: 'Zillow Observed Rent Index',
        asOf: monthYear(rentSrc.asOf),
        detail: `Typical rent $${live.zori.toLocaleString('en-US')} across ZIP ${live.zipsUsed?.join(', ')} × ${Math.round(RENT_1BR_SHARE * 100)}% for a 1BR`,
      };
    }
    if (live.felonies1km != null && meanCount > 0 && crimeSrc.asOf) {
      const idx = Math.round(meanPreset * Math.sqrt(live.felonies1km / meanCount));
      next.crimeIndex = Math.min(200, Math.max(20, idx));
      i.crimeIndex = {
        value: next.crimeIndex,
        preset: a.crimeIndex,
        source: 'NYPD complaint data',
        asOf: `Jan–${monthYear(crimeSrc.asOf)}`,
        detail: `${live.felonies1km.toLocaleString('en-US')} felonies reported within ${CRIME_RADIUS_KM} km this year`,
      };
    }
    info[a.id] = i;
    return next;
  });
  return { areas, info };
}

export const LIVE_SNAPSHOT: LiveSnapshot | null = (raw as LiveSnapshot)?.sources ? (raw as LiveSnapshot) : null;

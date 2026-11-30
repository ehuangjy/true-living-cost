/**
 * Refreshes src/data/live-data.json from free public sources (no API keys):
 *   - Zillow Observed Rent Index (ZORI) by ZIP  -> typical rent per area + year-over-year change
 *   - NYPD Complaint Data, current year to date -> felonies reported within 1 km (NYC areas)
 *
 * Run:  npm run data:refresh
 * If a source fails, its previous values are kept and the failure is recorded in the file.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { AREA_GEO } from '../src/data/areaGeo.ts';
import { parseCsvLine } from './csv.ts';

const OUT = new URL('../src/data/live-data.json', import.meta.url);
const ZORI_URL = 'https://files.zillowstatic.com/research/public_csvs/zori/Zip_zori_uc_sfrcondomfr_sm_month.csv';
const NYPD_URL = 'https://data.cityofnewyork.us/resource/5uac-w243.json';
const RADIUS_M = 1000;

interface SourceStatus {
  name: string;
  url: string;
  asOf: string | null;
  fetchedAt: string | null;
  ok: boolean;
  error?: string;
}
interface AreaLive {
  zori?: number;
  zoriYoY?: number | null;
  zipsUsed?: string[];
  felonies1km?: number;
}
interface LiveFile {
  generatedAt: string;
  sources: { rent: SourceStatus; crime: SourceStatus };
  areas: Record<string, AreaLive>;
}

async function get(url: string, attempts = 3): Promise<Response> {
  let last: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'true-living-cost-data-refresh' } });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return res;
    } catch (e) {
      last = e;
      await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
    }
  }
  throw last;
}

async function fetchRents(): Promise<{ asOf: string; perArea: Record<string, Pick<AreaLive, 'zori' | 'zoriYoY' | 'zipsUsed'>> }> {
  const text = await (await get(ZORI_URL)).text();
  const lines = text.split(/\r?\n/);
  const header = parseCsvLine(lines[0]);
  const zipCol = header.indexOf('RegionName');
  const lastCol = header.length - 1;
  const asOf = header[lastCol];
  const yearAgoCol = lastCol - 12;

  const wanted = new Set(Object.values(AREA_GEO).flatMap((g) => g.zips));
  const byZip = new Map<string, { now: number; yearAgo: number | null }>();
  for (const line of lines.slice(1)) {
    if (!line) continue;
    const row = parseCsvLine(line);
    const zip = row[zipCol]?.padStart(5, '0');
    if (!zip || !wanted.has(zip)) continue;
    const now = Number(row[lastCol]);
    if (!row[lastCol] || !Number.isFinite(now)) continue;
    const ya = Number(row[yearAgoCol]);
    byZip.set(zip, { now, yearAgo: row[yearAgoCol] && Number.isFinite(ya) ? ya : null });
  }

  const perArea: Record<string, Pick<AreaLive, 'zori' | 'zoriYoY' | 'zipsUsed'>> = {};
  for (const [id, geo] of Object.entries(AREA_GEO)) {
    const hits = geo.zips.filter((z) => byZip.has(z));
    if (hits.length === 0) continue;
    const vals = hits.map((z) => byZip.get(z)!);
    const zori = vals.reduce((s, v) => s + v.now, 0) / vals.length;
    const paired = vals.filter((v) => v.yearAgo != null);
    const yoy = paired.length ? paired.reduce((s, v) => s + v.now, 0) / paired.reduce((s, v) => s + v.yearAgo!, 0) - 1 : null;
    perArea[id] = { zori: Math.round(zori), zoriYoY: yoy == null ? null : Math.round(yoy * 1000) / 1000, zipsUsed: hits };
  }
  return { asOf, perArea };
}

async function socrata(params: Record<string, string>) {
  const url = `${NYPD_URL}?${new URLSearchParams(params)}`;
  return (await (await get(url)).json()) as Record<string, string>[];
}

async function fetchCrime(): Promise<{ asOf: string; perArea: Record<string, number> }> {
  const [range] = await socrata({ $select: 'max(cmplnt_fr_dt) as last' });
  const asOf = (range?.last ?? '').slice(0, 10);
  const perArea: Record<string, number> = {};
  for (const [id, geo] of Object.entries(AREA_GEO)) {
    if (!geo.nyc) continue;
    const [row] = await socrata({
      $select: 'count(*) as n',
      $where: `law_cat_cd='FELONY' AND within_circle(lat_lon, ${geo.lat}, ${geo.lon}, ${RADIUS_M})`,
    });
    perArea[id] = Number(row?.n ?? 0);
  }
  return { asOf, perArea };
}

async function main() {
  let prev: LiveFile | null = null;
  try {
    prev = JSON.parse(await readFile(OUT, 'utf8'));
  } catch {
    /* first run */
  }
  const now = new Date().toISOString();
  const areas: Record<string, AreaLive> = structuredClone(prev?.areas ?? {});
  const sources: LiveFile['sources'] = {
    rent: prev?.sources.rent ?? { name: 'Zillow Observed Rent Index (ZORI), by ZIP', url: ZORI_URL, asOf: null, fetchedAt: null, ok: false },
    crime: prev?.sources.crime ?? { name: 'NYPD Complaint Data, current year to date (NYC Open Data)', url: 'https://data.cityofnewyork.us/d/5uac-w243', asOf: null, fetchedAt: null, ok: false },
  };

  try {
    const { asOf, perArea } = await fetchRents();
    for (const [id, v] of Object.entries(perArea)) areas[id] = { ...areas[id], ...v };
    sources.rent = { ...sources.rent, asOf, fetchedAt: now, ok: true, error: undefined };
    console.log(`rent: ${Object.keys(perArea).length} areas, as of ${asOf}`);
  } catch (e) {
    sources.rent = { ...sources.rent, ok: false, error: String(e) };
    console.warn('rent: FAILED, keeping previous values.', e);
  }

  try {
    const { asOf, perArea } = await fetchCrime();
    for (const [id, n] of Object.entries(perArea)) areas[id] = { ...areas[id], felonies1km: n };
    sources.crime = { ...sources.crime, asOf, fetchedAt: now, ok: true, error: undefined };
    console.log(`crime: ${Object.keys(perArea).length} NYC areas, through ${asOf}`);
  } catch (e) {
    sources.crime = { ...sources.crime, ok: false, error: String(e) };
    console.warn('crime: FAILED, keeping previous values.', e);
  }

  const out: LiveFile = { generatedAt: now, sources, areas };
  await writeFile(OUT, JSON.stringify(out, null, 2) + '\n');
  console.log(`wrote ${OUT.pathname}`);
  if (!sources.rent.ok && !sources.crime.ok) process.exitCode = 1;
}

main();

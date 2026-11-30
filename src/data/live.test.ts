import { describe, expect, it } from 'vitest';
import { PRESET_AREAS } from './areas';
import { applyLive, RENT_1BR_SHARE, type LiveSnapshot } from './live';

const src = { name: 's', url: 'u', fetchedAt: '2026-11-30T00:00:00Z', ok: true };
const snap: LiveSnapshot = {
  generatedAt: '2026-11-30T00:00:00Z',
  sources: { rent: { ...src, asOf: '2026-10-31' }, crime: { ...src, asOf: '2026-09-30' } },
  areas: {
    uws: { zori: 5000, zoriYoY: 0.05, zipsUsed: ['10025'], felonies1km: 1000 },
    bayridge: { zori: 3000, zipsUsed: ['11209'], felonies1km: 250 },
    jc: { zori: 4000, zipsUsed: ['07302'] },
  },
};

describe('applyLive', () => {
  const { areas, info } = applyLive(PRESET_AREAS, snap);
  const byId = Object.fromEntries(areas.map((a) => [a.id, a]));
  const preset = Object.fromEntries(PRESET_AREAS.map((a) => [a.id, a]));

  it('derives 1BR rent from the Zillow index and records provenance', () => {
    expect(byId.uws.rent1br).toBe(Math.round((5000 * RENT_1BR_SHARE) / 5) * 5);
    expect(info.uws.rent1br?.preset).toBe(preset.uws.rent1br);
    expect(info.uws.rentYoY).toBe(0.05);
    expect(byId.jc.rent1br).toBe(Math.round((4000 * RENT_1BR_SHARE) / 5) * 5);
  });
  it('scales NYC crime to the preset scale with square-root compression', () => {
    const meanPreset = (preset.uws.crimeIndex + preset.bayridge.crimeIndex) / 2;
    expect(byId.uws.crimeIndex).toBe(Math.round(meanPreset * Math.sqrt(1000 / 625)));
    expect(byId.bayridge.crimeIndex).toBe(Math.round(meanPreset * Math.sqrt(250 / 625)));
    expect(byId.jc.crimeIndex).toBe(preset.jc.crimeIndex); // no NJ crime feed
  });
  it('leaves areas without data and the presets themselves untouched', () => {
    expect(byId.astoria).toBe(preset.astoria);
    expect(preset.uws.rent1br).toBe(4200);
  });
  it('returns presets when there is no snapshot', () => {
    expect(applyLive(PRESET_AREAS, null).areas).toBe(PRESET_AREAS);
  });
});

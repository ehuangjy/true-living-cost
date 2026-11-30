/**
 * Where each preset area is, for live-data lookups. No imports, so the
 * Node fetch script (scripts/fetch-live-data.ts) can load it directly.
 *
 * - zips: ZIP codes whose Zillow rent index is averaged for the area
 * - lat/lon: neighborhood center, used for "reported felonies within 1 km" (NYC only)
 */
export interface AreaGeo {
  zips: string[];
  lat: number;
  lon: number;
  /** Inside NYC, so NYPD open data covers it. */
  nyc: boolean;
}

export const AREA_GEO: Record<string, AreaGeo> = {
  ues: { zips: ['10021', '10028', '10065', '10075', '10128'], lat: 40.7736, lon: -73.9566, nyc: true },
  uws: { zips: ['10023', '10024', '10025'], lat: 40.787, lon: -73.9754, nyc: true },
  midtown: { zips: ['10019', '10036', '10018'], lat: 40.7638, lon: -73.9918, nyc: true },
  fidi: { zips: ['10004', '10005', '10006', '10038'], lat: 40.7075, lon: -74.0113, nyc: true },
  wburg: { zips: ['11211', '11249'], lat: 40.7081, lon: -73.9571, nyc: true },
  pslope: { zips: ['11215', '11217'], lat: 40.671, lon: -73.9814, nyc: true },
  bushwick: { zips: ['11237', '11221'], lat: 40.6944, lon: -73.9213, nyc: true },
  bayridge: { zips: ['11209'], lat: 40.6264, lon: -74.0299, nyc: true },
  astoria: { zips: ['11102', '11103', '11105', '11106'], lat: 40.7644, lon: -73.9235, nyc: true },
  lic: { zips: ['11101', '11109'], lat: 40.7447, lon: -73.9485, nyc: true },
  jheights: { zips: ['11372'], lat: 40.7557, lon: -73.8831, nyc: true },
  flushing: { zips: ['11354', '11355'], lat: 40.758, lon: -73.8303, nyc: true },
  riverdale: { zips: ['10463', '10471'], lat: 40.89, lon: -73.9126, nyc: true },
  stgeorge: { zips: ['10301'], lat: 40.6437, lon: -74.0776, nyc: true },
  jc: { zips: ['07302', '07310', '07311'], lat: 40.7178, lon: -74.0431, nyc: false },
  hoboken: { zips: ['07030'], lat: 40.744, lon: -74.0324, nyc: false },
  newark: { zips: ['07102', '07105'], lat: 40.7357, lon: -74.1724, nyc: false },
  weehawken: { zips: ['07086'], lat: 40.7695, lon: -74.0204, nyc: false },
  fortlee: { zips: ['07024'], lat: 40.8509, lon: -73.9701, nyc: false },
  montclair: { zips: ['07042', '07043'], lat: 40.8259, lon: -74.209, nyc: false },
  yonkers: { zips: ['10701', '10704', '10705'], lat: 40.9312, lon: -73.8988, nyc: false },
  newro: { zips: ['10801', '10805'], lat: 40.9115, lon: -73.7824, nyc: false },
};

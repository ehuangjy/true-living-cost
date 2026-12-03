/**
 * Preset NYC-metro areas. All numbers are rounded planning estimates (late 2025 / 2026),
 * not quotes. Every value is editable in the UI. See ASSUMPTIONS for sources & method.
 */
import type { HubId } from './hubs';
import { applyLive, LIVE_SNAPSHOT, type AreaLiveInfo } from './live';

export type TaxJurisdiction = 'NYC' | 'NY' | 'YONKERS' | 'NJ';

export interface Area {
  id: string;
  name: string;
  region: string;
  state: 'NY' | 'NJ';
  tax: TaxJurisdiction;
  /** Typical market asking rent for a 1-bedroom. Studio/2BR derived via multipliers. */
  rent1br: number;
  /** Electric + gas + internet (+ heat where tenants usually pay it). */
  utilities: number;
  /** Laundromat / shared laundry spend when in-unit laundry is uncommon. */
  laundry: number;
  renterInsurance: number;
  /** Full-coverage auto insurance for a typical driver garaged here. */
  carInsurance: number;
  /** Monthly garage / reserved spot; street parking is possible in some areas (override to 0). */
  parking: number;
  salesTax: number;
  /** Everyday spending price level, NYC average = 100. */
  priceIndex: number;
  /** Rough relative crime level, NYC citywide average = 100. */
  crimeIndex: number;
  /** One-way transit minutes to each hub [MID, FIDI, DTBK, LIC, JC, NWK]. */
  minutes: [number, number, number, number, number, number];
  /** One-way transit fare to each hub, same order. */
  fares: [number, number, number, number, number, number];
  /** Monthly commuter pass for the origin leg (rail/bus), if one exists; covers `covers` of each one-way fare. */
  pass?: { monthly: number; covers: number; name: string };
  /** Origin uses NYC subway/bus, so OMNY's weekly fare cap applies. */
  omny: boolean;
  /** Most households here keep a car for errands (defaults the car toggle on). */
  carNeeded?: boolean;
  note?: string;
}

const NYC: [number, number, number, number, number, number] = [3, 3, 3, 3, 6, 6];

/** Built-in estimates. Live data (src/data/live-data.json) is layered on top of these. */
export const PRESET_AREAS: Area[] = [
  // ── Manhattan
  { id: 'ues', name: 'Upper East Side', region: 'Manhattan', state: 'NY', tax: 'NYC', rent1br: 4000, utilities: 160, laundry: 60, renterInsurance: 20, carInsurance: 300, parking: 600, salesTax: 0.08875, priceIndex: 112, crimeIndex: 70, minutes: [20, 30, 35, 25, 45, 60], fares: NYC, omny: true },
  { id: 'uws', name: 'Upper West Side', region: 'Manhattan', state: 'NY', tax: 'NYC', rent1br: 4200, utilities: 160, laundry: 60, renterInsurance: 20, carInsurance: 300, parking: 575, salesTax: 0.08875, priceIndex: 112, crimeIndex: 75, minutes: [18, 30, 40, 30, 40, 55], fares: NYC, omny: true },
  { id: 'midtown', name: 'Midtown / Hell’s Kitchen', region: 'Manhattan', state: 'NY', tax: 'NYC', rent1br: 4600, utilities: 160, laundry: 50, renterInsurance: 22, carInsurance: 310, parking: 650, salesTax: 0.08875, priceIndex: 118, crimeIndex: 150, minutes: [8, 20, 30, 15, 30, 45], fares: NYC, omny: true },
  { id: 'fidi', name: 'Financial District', region: 'Manhattan', state: 'NY', tax: 'NYC', rent1br: 4500, utilities: 150, laundry: 20, renterInsurance: 20, carInsurance: 300, parking: 600, salesTax: 0.08875, priceIndex: 115, crimeIndex: 90, minutes: [20, 8, 15, 30, 15, 35], fares: NYC, omny: true },
  // ── Brooklyn
  { id: 'wburg', name: 'Williamsburg', region: 'Brooklyn', state: 'NY', tax: 'NYC', rent1br: 4300, utilities: 160, laundry: 50, renterInsurance: 22, carInsurance: 360, parking: 300, salesTax: 0.08875, priceIndex: 110, crimeIndex: 90, minutes: [30, 30, 25, 25, 40, 60], fares: NYC, omny: true },
  { id: 'pslope', name: 'Park Slope', region: 'Brooklyn', state: 'NY', tax: 'NYC', rent1br: 3700, utilities: 160, laundry: 60, renterInsurance: 20, carInsurance: 350, parking: 275, salesTax: 0.08875, priceIndex: 108, crimeIndex: 70, minutes: [35, 25, 15, 40, 40, 60], fares: NYC, omny: true },
  { id: 'bushwick', name: 'Bushwick', region: 'Brooklyn', state: 'NY', tax: 'NYC', rent1br: 3000, utilities: 170, laundry: 60, renterInsurance: 24, carInsurance: 380, parking: 200, salesTax: 0.08875, priceIndex: 98, crimeIndex: 115, minutes: [40, 35, 30, 35, 50, 70], fares: NYC, omny: true },
  { id: 'bayridge', name: 'Bay Ridge', region: 'Brooklyn', state: 'NY', tax: 'NYC', rent1br: 2400, utilities: 170, laundry: 60, renterInsurance: 18, carInsurance: 360, parking: 175, salesTax: 0.08875, priceIndex: 96, crimeIndex: 60, minutes: [50, 40, 35, 55, 55, 75], fares: NYC, omny: true },
  // ── Queens
  { id: 'astoria', name: 'Astoria', region: 'Queens', state: 'NY', tax: 'NYC', rent1br: 2900, utilities: 165, laundry: 60, renterInsurance: 20, carInsurance: 330, parking: 200, salesTax: 0.08875, priceIndex: 98, crimeIndex: 75, minutes: [25, 40, 45, 12, 50, 70], fares: NYC, omny: true },
  { id: 'lic', name: 'Long Island City', region: 'Queens', state: 'NY', tax: 'NYC', rent1br: 4100, utilities: 150, laundry: 15, renterInsurance: 20, carInsurance: 330, parking: 325, salesTax: 0.08875, priceIndex: 105, crimeIndex: 85, minutes: [12, 25, 30, 8, 40, 55], fares: NYC, omny: true },
  { id: 'jheights', name: 'Jackson Heights', region: 'Queens', state: 'NY', tax: 'NYC', rent1br: 2400, utilities: 165, laundry: 60, renterInsurance: 20, carInsurance: 340, parking: 175, salesTax: 0.08875, priceIndex: 92, crimeIndex: 95, minutes: [30, 45, 50, 20, 55, 75], fares: NYC, omny: true },
  { id: 'flushing', name: 'Flushing', region: 'Queens', state: 'NY', tax: 'NYC', rent1br: 2500, utilities: 165, laundry: 55, renterInsurance: 20, carInsurance: 320, parking: 175, salesTax: 0.08875, priceIndex: 94, crimeIndex: 70, minutes: [45, 60, 60, 35, 70, 90], fares: NYC, omny: true },
  // ── Bronx / Staten Island
  { id: 'riverdale', name: 'Riverdale', region: 'Bronx', state: 'NY', tax: 'NYC', rent1br: 2300, utilities: 165, laundry: 45, renterInsurance: 18, carInsurance: 390, parking: 150, salesTax: 0.08875, priceIndex: 98, crimeIndex: 55, minutes: [45, 60, 70, 55, 65, 85], fares: NYC, omny: true },
  { id: 'stgeorge', name: 'St. George', region: 'Staten Island', state: 'NY', tax: 'NYC', rent1br: 2000, utilities: 180, laundry: 45, renterInsurance: 18, carInsurance: 280, parking: 100, salesTax: 0.08875, priceIndex: 96, crimeIndex: 100, minutes: [55, 35, 50, 65, 55, 70], fares: NYC, omny: true, note: 'Staten Island Ferry is free; fare is the subway leg.' },
  // ── New Jersey
  { id: 'jc', name: 'Jersey City (Downtown)', region: 'New Jersey', state: 'NJ', tax: 'NJ', rent1br: 3600, utilities: 210, laundry: 20, renterInsurance: 16, carInsurance: 230, parking: 275, salesTax: 0.06625, priceIndex: 100, crimeIndex: 85, minutes: [30, 12, 30, 40, 8, 25], fares: [3, 3, 6, 6, 0, 3], omny: false, note: 'PATH $3 per ride; no NYC city income tax.' },
  { id: 'hoboken', name: 'Hoboken', region: 'New Jersey', state: 'NJ', tax: 'NJ', rent1br: 3500, utilities: 210, laundry: 35, renterInsurance: 16, carInsurance: 220, parking: 300, salesTax: 0.06625, priceIndex: 102, crimeIndex: 55, minutes: [25, 20, 35, 35, 15, 30], fares: [3, 3, 6, 6, 3, 3], omny: false },
  { id: 'newark', name: 'Newark (Downtown/Ironbound)', region: 'New Jersey', state: 'NJ', tax: 'NJ', rent1br: 2100, utilities: 220, laundry: 45, renterInsurance: 22, carInsurance: 320, parking: 125, salesTax: 0.06625, priceIndex: 92, crimeIndex: 140, minutes: [30, 30, 50, 50, 25, 10], fares: [3, 3, 6, 6, 3, 0], omny: false, note: 'Parts of Newark are an Urban Enterprise Zone (reduced sales tax at participating retailers).' },
  { id: 'weehawken', name: 'Weehawken', region: 'New Jersey', state: 'NJ', tax: 'NJ', rent1br: 3200, utilities: 210, laundry: 25, renterInsurance: 15, carInsurance: 210, parking: 200, salesTax: 0.06625, priceIndex: 100, crimeIndex: 60, minutes: [20, 35, 45, 30, 20, 40], fares: [4.25, 7.25, 7.25, 7.25, 2.25, 5.25], pass: { monthly: 130, covers: 4.25, name: 'NJ Transit bus monthly' }, omny: false },
  { id: 'fortlee', name: 'Fort Lee', region: 'New Jersey', state: 'NJ', tax: 'NJ', rent1br: 2600, utilities: 210, laundry: 25, renterInsurance: 15, carInsurance: 200, parking: 100, salesTax: 0.06625, priceIndex: 98, crimeIndex: 40, minutes: [40, 55, 65, 50, 50, 60], fares: [4.5, 7.5, 7.5, 7.5, 6, 8], pass: { monthly: 145, covers: 4.5, name: 'NJ Transit bus monthly' }, omny: false, carNeeded: true },
  { id: 'montclair', name: 'Montclair', region: 'New Jersey', state: 'NJ', tax: 'NJ', rent1br: 2500, utilities: 230, laundry: 15, renterInsurance: 14, carInsurance: 170, parking: 40, salesTax: 0.06625, priceIndex: 100, crimeIndex: 45, minutes: [50, 55, 70, 65, 50, 30], fares: [7, 10, 10, 10, 7, 3.5], pass: { monthly: 220, covers: 7, name: 'NJ Transit rail monthly' }, omny: false, carNeeded: true, note: 'Suburban: most households keep a car for errands.' },
  // ── Westchester
  { id: 'yonkers', name: 'Yonkers', region: 'Westchester', state: 'NY', tax: 'YONKERS', rent1br: 2200, utilities: 200, laundry: 35, renterInsurance: 16, carInsurance: 230, parking: 100, salesTax: 0.08875, priceIndex: 96, crimeIndex: 75, minutes: [40, 55, 65, 50, 70, 85], fares: [11.5, 14.5, 14.5, 14.5, 17.5, 17.5], pass: { monthly: 255, covers: 11.5, name: 'Metro-North monthly' }, omny: false, carNeeded: true, note: 'Yonkers adds a resident income-tax surcharge on top of NY State tax.' },
  { id: 'newro', name: 'New Rochelle', region: 'Westchester', state: 'NY', tax: 'NY', rent1br: 2500, utilities: 210, laundry: 25, renterInsurance: 15, carInsurance: 200, parking: 75, salesTax: 0.08375, priceIndex: 100, crimeIndex: 50, minutes: [40, 55, 65, 50, 70, 85], fares: [13.5, 16.5, 16.5, 16.5, 19.5, 19.5], pass: { monthly: 295, covers: 13.5, name: 'Metro-North monthly' }, omny: false, carNeeded: true },
];

// Unit tests run on the fixed built-in estimates so results don't shift when the data refreshes.
const live = applyLive(PRESET_AREAS, import.meta.env?.MODE === 'test' ? null : LIVE_SNAPSHOT);
/** Areas with live data applied where available. */
export const AREAS: Area[] = live.areas;
export const AREA_BY_ID: Record<string, Area> = Object.fromEntries(AREAS.map((a) => [a.id, a]));
/** Which numbers are live, from where, and what the built-in estimate was. */
export const LIVE_INFO: Record<string, AreaLiveInfo> = live.info;

export type UnitSize = 'room' | 'studio' | '1br' | '2br' | '3br';
/** Rent relative to a 1BR. A private room in a shared apartment is about half. */
export const UNIT_MULTIPLIER: Record<UnitSize, number> = { room: 0.5, studio: 0.82, '1br': 1, '2br': 1.38, '3br': 1.75 };
export const UNIT_LABEL: Record<UnitSize, string> = { room: 'Room in a shared apartment', studio: 'Studio', '1br': '1 bedroom', '2br': '2 bedrooms', '3br': '3 bedrooms' };

/** Fare constants used by the engine. */
export const FARES = {
  subway: 3.0,
  /** OMNY: after this much in subway/bus fares within 7 days, rides are free. */
  omnyWeeklyCap: 35,
  congestionCharge: 9,
  /** Hudson River tunnel / bridge toll (E-ZPass, peak), charged entering NY. */
  hudsonToll: 16.5,
  verrazzanoToll: 7,
};

export const HUB_INDEX: Record<Exclude<HubId, 'REMOTE'>, number> = { MID: 0, FIDI: 1, DTBK: 2, LIC: 3, JC: 4, NWK: 5 };

export const ASSUMPTIONS: { topic: string; detail: string }[] = [
  { topic: 'Rents (live)', detail: 'From the Zillow Observed Rent Index, refreshed monthly: the typical market rent across each neighborhood’s ZIP codes. Zillow’s figure covers all apartment sizes, so a 1BR is taken as 86% of it; studio ≈ 82%, 2BR ≈ 138%, 3BR ≈ 175% of a 1BR. Always replace with the real listing you are considering.' },
  { topic: 'Transit fares', detail: 'Subway/bus $3.00 per ride with the OMNY weekly cap; PATH $3.00; NJ Transit and Metro-North monthly passes approximated from published fare tables. Verify at mta.info, panynj.gov/path and njtransit.com.' },
  { topic: 'Driving', detail: 'Manhattan Congestion Relief Zone charge ($9 peak) for Midtown/FiDi hubs; Hudson crossing toll ≈ $16.50 E-ZPass peak; Verrazzano ≈ $7. Garage and insurance figures are typical, not quotes — insurance varies hugely by driver.' },
  { topic: 'Income taxes', detail: 'State + city only (federal tax is the same wherever you live, so it cancels out). NYC residents pay NYC income tax (≈3.1–3.9%). NJ residents working in NY pay NY non-resident tax and get an NJ credit, so they pay roughly the higher of the two state taxes and no NYC tax. Yonkers residents pay a 16.75% surcharge on NY tax. Uses approximate 2025–26 brackets and standard deductions; ignores credits, itemizing and local quirks.' },
  { topic: 'Safety (live for NYC)', detail: 'NYC neighborhoods: felonies reported to the NYPD within 1 km of the neighborhood center this year (NYC Open Data), compared with the other NYC areas here. The ratio is square-root compressed, because busy commercial blocks log many incidents against visitors rather than residents. New Jersey and Westchester still use built-in estimates on the same scale. The index drives an expected-loss estimate (theft, deductibles, package losses) and a safety-extras allowance.' },
  { topic: 'Everyday prices', detail: 'Price index scales your groceries/household/dining budget (NYC average = 100). About half of that spending is assumed taxable at the local sales-tax rate.' },
  { topic: 'Moving & fees', detail: 'One-time costs (movers, broker fee, deposit) are spread over how long you plan to stay. Since NYC’s FARE Act (2025), tenants generally don’t pay the landlord’s broker — override if you hire your own.' },
  { topic: 'Rooms and short stays', detail: 'A private room in a shared apartment is priced at about half a 1-bedroom, with a share of the utilities. For stays under 6 months, where you live doesn’t change which state or city taxes your pay, so income tax is left out of the comparison, and moving is priced as a light move (about $400).' },
  { topic: 'Moving here', detail: 'If you don’t live in the New York area yet, every place is compared with a starting point: a neighborhood you name, or the one with the shortest commute to your work. Moving costs apply to every option, since you’re moving either way.' },
  { topic: 'Nights out', detail: 'Each night out adds a trip into Midtown and the trip home after midnight. That’s a $3 fare where the subway, PATH or Staten Island Ferry runs all night, and an estimated rideshare or late train elsewhere (about $15 to $75).' },
  { topic: 'Neighborhood guide', detail: 'The 1-to-5 ratings for nightlife, restaurants, parks, arts and quiet, and the one-line descriptions, are our own editorial judgment rather than measured data. Use them as a starting point and visit before you decide.' },
  { topic: 'Time', detail: 'Commute time is shown in hours and valued at your “value of time” rate. It is kept separate from cash costs unless you turn on “count time as money”.' },
];

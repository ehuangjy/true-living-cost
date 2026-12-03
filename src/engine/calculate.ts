import { AREA_BY_ID, FARES, HUB_INDEX, UNIT_MULTIPLIER, type Area, type UnitSize } from '../data/areas';
import { HUBS } from '../data/hubs';
import { LIFESTYLE } from '../data/lifestyle';
import { annualIncomeTax } from './taxes';
import type { Category, Household, LineItem, Scenario, ScenarioInputs, ScenarioResult } from './types';

export const WEEKS_PER_MONTH = 52 / 12;
/** Baseline expected annual loss from property crime, deductibles, package theft etc. at crime index 100. */
export const BASE_CRIME_LOSS_PER_YEAR = 240;
/** Opportunity cost rate on money tied up in a security deposit. */
export const DEPOSIT_YIELD = 0.04;

const round5 = (n: number) => Math.round(n / 5) * 5;

/** Stays shorter than this don't change which state or city taxes you, so income tax is left out. */
export const SHORT_STAY_MONTHS = 6;
export const stayMonths = (hh: Household) => Math.max(1, Math.round(hh.yearsStaying * 12));
export const isShortStay = (hh: Household) => stayMonths(hh) < SHORT_STAY_MONTHS;
/** Typical one-time moving cost: movers for a long stay, a few rides with suitcases for a short one. */
export const movingCostFor = (hh: Household) => (isShortStay(hh) ? 400 : 2000);

/**
 * Above-average-crime areas get a default allowance for things people actually buy there:
 * late-night rideshares instead of walking, better locks / camera, package lockers.
 * $1/mo per index point above 100. Fully editable.
 */
export const suggestedSecurityExtras = (crimeIndex: number) => (crimeIndex > 100 ? round5(crimeIndex - 100) : 0);

/** Is this home→hub trip a Hudson River crossing (tolled by car)? */
function crossesHudson(area: Area, hubState: 'NY' | 'NJ' | 'HOME') {
  return hubState !== 'HOME' && area.state !== hubState;
}

/** Defaults for a scenario derived purely from the preset area + household. */
export function areaDefaults(area: Area, hh: Household, isCurrent: boolean, unitSize: UnitSize = hh.unitSize): ScenarioInputs {
  const hub = HUBS[hh.workHub];
  const idx = hh.workHub === 'REMOTE' ? -1 : HUB_INDEX[hh.workHub];
  const rent = round5(area.rent1br * UNIT_MULTIPLIER[unitSize]);
  const sizeFactor = UNIT_MULTIPLIER[unitSize];
  return {
    hasCar: hh.hasCar || !!area.carNeeded,
    rent,
    // A room's share of a shared apartment's utilities.
    utilities: round5(area.utilities * (unitSize === 'room' ? 0.5 : 0.7 + 0.3 * sizeFactor)),
    laundry: area.laundry,
    renterInsurance: area.renterInsurance,
    carInsurance: area.carInsurance,
    parking: area.parking,
    commuteMinutes: idx < 0 ? 0 : area.minutes[idx],
    oneWayFare: idx < 0 ? 0 : area.fares[idx],
    passMonthly: area.pass?.monthly ?? 0,
    passCovers: area.pass?.covers ?? 0,
    omny: area.omny,
    tax: area.tax,
    salesTax: area.salesTax,
    priceIndex: area.priceIndex,
    crimeIndex: area.crimeIndex,
    securityExtras: suggestedSecurityExtras(area.crimeIndex),
    movingCost: isCurrent && !hh.newcomer ? 0 : movingCostFor(hh),
    brokerFee: 0,
    driveToll: crossesHudson(area, hub.state) ? FARES.hudsonToll : area.id === 'stgeorge' && idx >= 0 ? FARES.verrazzanoToll : 0,
  };
}

export function resolveInputs(s: Scenario, hh: Household): ScenarioInputs {
  const area = AREA_BY_ID[s.areaId];
  return { ...areaDefaults(area, hh, s.isCurrent, s.unitSize ?? hh.unitSize), ...s.overrides };
}

/** Monthly transit spend for commute + other trips, honoring passes and the OMNY weekly cap. */
export function transitMonthly(inp: ScenarioInputs, hh: Household, commuteByTransit: boolean): number {
  const commuteTripsPerWeek = commuteByTransit ? hh.officeDaysPerWeek * 2 : 0;
  const otherFare = FARES.subway;

  if (inp.omny) {
    // Everything is subway/bus-priced except any connector beyond the base fare (e.g. +PATH).
    const subwayWeekly = Math.min(FARES.omnyWeeklyCap, (commuteTripsPerWeek + hh.otherTripsPerWeek) * FARES.subway);
    const extraWeekly = commuteTripsPerWeek * Math.max(0, inp.oneWayFare - FARES.subway);
    return (subwayWeekly + extraWeekly) * WEEKS_PER_MONTH;
  }

  const commuteTrips = commuteTripsPerWeek * WEEKS_PER_MONTH;
  const payPerRide = commuteTrips * inp.oneWayFare;
  const withPass =
    inp.passMonthly > 0 && commuteTrips > 0
      ? inp.passMonthly + commuteTrips * Math.max(0, inp.oneWayFare - inp.passCovers)
      : Infinity;
  const other = hh.otherTripsPerWeek * otherFare * WEEKS_PER_MONTH;
  return Math.min(payPerRide, withPass) + other;
}

export function calculate(s: Scenario, hh: Household): ScenarioResult {
  const inp = resolveInputs(s, hh);
  const hub = HUBS[hh.workHub];
  const items: LineItem[] = [];
  const add = (category: Category, label: string, monthly: number) => {
    if (Math.abs(monthly) >= 0.5) items.push({ category, label, monthly });
  };

  // Housing
  add('housing', 'Rent', inp.rent);
  add('housing', 'Utilities & internet', inp.utilities);
  add('housing', 'Laundry', inp.laundry);
  add('housing', 'Renters insurance', inp.renterInsurance);

  // Transportation
  const remote = hh.workHub === 'REMOTE';
  const driving = inp.hasCar && hh.driveToWork && !remote;
  add('transport', driving ? 'Transit (non-commute trips)' : 'Transit fares', transitMonthly(inp, hh, !driving && !remote));
  if (inp.hasCar) {
    add('transport', 'Car payment', hh.carPayment);
    add('transport', 'Car insurance', inp.carInsurance);
    add('transport', 'Gas, maintenance & registration', hh.carRunning);
    add('transport', 'Home parking', inp.parking);
  }
  const nights = hh.nightsOutPerMonth ?? 0;
  if (nights > 0) {
    const area = AREA_BY_ID[s.areaId];
    const into = area.fares[HUB_INDEX.MID];
    add('transport', 'Nights out: trips in and home late', nights * (into + (LIFESTYLE[area.id]?.lateNightHome ?? into)));
  }
  if (driving) {
    const days = hh.officeDaysPerWeek * WEEKS_PER_MONTH;
    add('transport', 'Tolls', days * inp.driveToll);
    if (hub.congestionZone) add('transport', 'Congestion pricing', days * FARES.congestionCharge);
    add('transport', 'Parking at work', days * hub.dailyParking);
  }

  // Taxes (left out for short stays, where they're the same wherever you live)
  if (!isShortStay(hh)) {
    const tax = annualIncomeTax(hh.income, hh.filing, inp.tax, hub.state);
    for (const p of tax.parts) add('taxes', p.label, p.amount / 12);
  }

  // Everyday living
  const everyday = hh.everydaySpend * (inp.priceIndex / 100);
  add('living', 'Groceries, household & dining', everyday);
  add('living', 'Sales tax (≈half of spending)', everyday * 0.5 * inp.salesTax);

  // Safety & security
  add('safety', 'Expected crime-related losses', (BASE_CRIME_LOSS_PER_YEAR * (inp.crimeIndex / 100)) / 12);
  add('safety', 'Security extras', inp.securityExtras);

  // One-time, spread over the stay
  const months = stayMonths(hh);
  const oneTimeTotal = inp.movingCost + inp.brokerFee;
  add('oneTime', 'Moving & broker fee', oneTimeTotal / months);
  if (!s.isCurrent || hh.newcomer) add('oneTime', 'Deposit opportunity cost', (inp.rent * DEPOSIT_YIELD) / 12);

  const byCategory = { housing: 0, transport: 0, taxes: 0, living: 0, safety: 0, oneTime: 0 } as Record<Category, number>;
  for (const it of items) byCategory[it.category] += it.monthly;

  const commuteMinutes = driving ? inp.commuteMinutes * 0.9 : inp.commuteMinutes;
  const commuteHoursPerMonth = remote ? 0 : (commuteMinutes * 2 * hh.officeDaysPerWeek * WEEKS_PER_MONTH) / 60;
  const timeValueMonthly = commuteHoursPerMonth * hh.valueOfTime;
  const cash = items.reduce((s, it) => s + it.monthly, 0);

  return {
    scenario: s,
    inputs: inp,
    items,
    byCategory,
    monthly: cash + (hh.countTimeAsMoney ? timeValueMonthly : 0),
    commuteHoursPerMonth,
    timeValueMonthly,
    oneTimeTotal,
  };
}

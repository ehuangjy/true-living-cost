import { describe, expect, it } from 'vitest';
import { annualIncomeTax, njTax, nycTax, nyStateTax, progressive } from './taxes';
import { calculate, transitMonthly, resolveInputs, WEEKS_PER_MONTH } from './calculate';
import { compare, projection, suggest } from './compare';
import type { Household, Scenario } from './types';

const hh: Household = {
  income: 120000, filing: 'single', workHub: 'MID', officeDaysPerWeek: 5, otherTripsPerWeek: 4,
  unitSize: '1br', hasCar: false, driveToWork: false, carPayment: 450, carRunning: 200,
  everydaySpend: 900, yearsStaying: 3, valueOfTime: 30, countTimeAsMoney: false,
};
const scen = (areaId: string, isCurrent = false, overrides = {}): Scenario => ({ id: areaId, label: areaId, areaId, isCurrent, overrides });

describe('taxes', () => {
  it('progressive brackets', () => {
    expect(progressive(15000, [[10000, 0.1], [Infinity, 0.2]])).toBeCloseTo(2000);
    expect(progressive(0, [[10000, 0.1]])).toBe(0);
  });
  it('NYC resident working in NYC pays NY state + NYC tax', () => {
    const t = annualIncomeTax(120000, 'single', 'NYC', 'NY');
    expect(t.total).toBeCloseTo(nyStateTax(120000, 'single') + nycTax(120000, 'single'));
    expect(nycTax(120000, 'single')).toBeGreaterThan(4000);
  });
  it('NJ resident working in NY pays ~max(NY, NJ) and no NYC tax', () => {
    const t = annualIncomeTax(120000, 'single', 'NJ', 'NY');
    expect(t.total).toBeCloseTo(Math.max(nyStateTax(120000, 'single'), njTax(120000, 'single')));
    expect(t.parts.some((p) => p.label.includes('NYC'))).toBe(false);
  });
  it('NJ resident working in NJ pays only NJ', () => {
    expect(annualIncomeTax(80000, 'married', 'NJ', 'NJ').total).toBeCloseTo(njTax(80000, 'married'));
  });
  it('Yonkers adds a surcharge', () => {
    expect(annualIncomeTax(100000, 'single', 'YONKERS', 'NY').total).toBeGreaterThan(annualIncomeTax(100000, 'single', 'NY', 'NY').total);
  });
});

describe('transit', () => {
  it('applies the OMNY weekly cap for subway riders', () => {
    const inp = resolveInputs(scen('ues', true), hh); // 10 commute + 4 other = 14 rides > cap
    expect(transitMonthly(inp, hh, true)).toBeCloseTo(35 * WEEKS_PER_MONTH);
  });
  it('uses the monthly pass when cheaper than paying per ride', () => {
    const inp = resolveInputs(scen('yonkers'), hh);
    const cost = transitMonthly(inp, hh, true);
    expect(cost).toBeLessThan(10 * WEEKS_PER_MONTH * inp.oneWayFare);
    expect(cost).toBeGreaterThan(inp.passMonthly);
  });
});

describe('scenario + comparison', () => {
  it('Manhattan $4,200 vs Jersey City $3,300: rent savings partly offset, taxes drop', () => {
    const cur = calculate(scen('uws', true, { rent: 4200 }), hh);
    const jc = calculate(scen('jc', false, { rent: 3300 }), hh);
    const c = compare(cur, jc, hh);
    expect(c.rentSavings).toBe(900);
    expect(c.categoryDelta.taxes).toBeLessThan(-300); // no NYC city tax
    expect(c.deltaMonthly).toBeLessThan(0); // still saves overall
    expect(c.breakEvenMonths).not.toBeNull();
    expect(c.headline).toMatch(/Rent is \$900 cheaper/);
  });
  it('a cheaper-rent area can cost more once a car and commute are counted', () => {
    const driver = { ...hh, hasCar: true, driveToWork: true };
    const cur = calculate(scen('lic', true), { ...hh });
    const far = calculate(scen('montclair'), driver);
    const c = compare(cur, far, driver);
    expect(c.rentSavings).toBeGreaterThan(1000);
    expect(c.hiddenDelta).toBeGreaterThan(c.rentSavings); // hidden costs eat all of it
    expect(c.verdict).toBe('costs');
  });
  it('time is excluded from cash total unless toggled', () => {
    const a = calculate(scen('flushing', true), hh);
    const b = calculate(scen('flushing', true), { ...hh, countTimeAsMoney: true });
    expect(b.monthly - a.monthly).toBeCloseTo(a.timeValueMonthly);
    expect(a.commuteHoursPerMonth).toBeCloseTo((45 * 2 * 5 * WEEKS_PER_MONTH) / 60);
  });
  it('projection starts at one-time cost and grows linearly', () => {
    const r = calculate(scen('jc'), hh);
    const p = projection(r, hh, 5);
    expect(p[0]).toBe(r.oneTimeTotal);
    expect(p[2] - p[1]).toBeCloseTo(p[1] - p[0]);
  });
  it('suggestions respect commute and safety limits, sorted cheapest first', () => {
    const cur = calculate(scen('uws', true), hh);
    const s = suggest(cur, hh, { maxCommute: 40, maxCrime: 80 });
    expect(s.length).toBeGreaterThan(0);
    for (const x of s) {
      expect(x.commuteMinutes).toBeLessThanOrEqual(40);
      expect(x.crimeIndex).toBeLessThanOrEqual(80);
    }
    for (let i = 1; i < s.length; i++) expect(s[i].deltaMonthly).toBeGreaterThanOrEqual(s[i - 1].deltaMonthly);
  });
});

describe('per-place car', () => {
  it('car-dependent areas default to keeping a car; others follow the household', () => {
    expect(resolveInputs(scen('montclair'), hh).hasCar).toBe(true);
    expect(resolveInputs(scen('jc'), hh).hasCar).toBe(false);
    expect(resolveInputs(scen('jc'), { ...hh, hasCar: true }).hasCar).toBe(true);
  });
  it('car costs appear only where a car is kept, and can be overridden off', () => {
    const withCar = calculate(scen('montclair'), hh);
    const noCar = calculate(scen('montclair', false, { hasCar: false }), hh);
    expect(withCar.items.some((i) => i.label === 'Car payment')).toBe(true);
    expect(noCar.items.some((i) => i.label === 'Car payment')).toBe(false);
    expect(withCar.byCategory.transport - noCar.byCategory.transport).toBeCloseTo(hh.carPayment + hh.carRunning + withCar.inputs.carInsurance + withCar.inputs.parking);
  });
});

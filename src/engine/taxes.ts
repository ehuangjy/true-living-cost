/**
 * Simplified state + city income tax (wage income, standard deduction, no credits).
 * Federal tax is identical wherever you live in the region, so it is excluded.
 * Brackets are approximate 2025–26 figures.
 */
import type { TaxJurisdiction } from '../data/areas';
import type { FilingStatus } from './types';

type Bracket = [upTo: number, rate: number];

const NY_STATE: Record<FilingStatus, Bracket[]> = {
  single: [[8500, 0.04], [11700, 0.045], [13900, 0.0525], [80650, 0.055], [215400, 0.06], [1077550, 0.0685], [5e6, 0.0965], [25e6, 0.103], [Infinity, 0.109]],
  married: [[17150, 0.04], [23600, 0.045], [27900, 0.0525], [161550, 0.055], [323200, 0.06], [2155350, 0.0685], [5e6, 0.0965], [25e6, 0.103], [Infinity, 0.109]],
};
const NY_STD: Record<FilingStatus, number> = { single: 8000, married: 16050 };

const NYC_CITY: Record<FilingStatus, Bracket[]> = {
  single: [[12000, 0.03078], [25000, 0.03762], [50000, 0.03819], [Infinity, 0.03876]],
  married: [[21600, 0.03078], [45000, 0.03762], [90000, 0.03819], [Infinity, 0.03876]],
};

const NJ: Record<FilingStatus, Bracket[]> = {
  single: [[20000, 0.014], [35000, 0.0175], [40000, 0.035], [75000, 0.05525], [500000, 0.0637], [1e6, 0.0897], [Infinity, 0.1075]],
  married: [[20000, 0.014], [50000, 0.0175], [70000, 0.0245], [80000, 0.035], [150000, 0.05525], [500000, 0.0637], [1e6, 0.0897], [Infinity, 0.1075]],
};
const NJ_EXEMPTION: Record<FilingStatus, number> = { single: 1000, married: 2000 };

const YONKERS_SURCHARGE = 0.1675;

export function progressive(taxable: number, brackets: Bracket[]): number {
  let tax = 0;
  let lower = 0;
  for (const [upTo, rate] of brackets) {
    if (taxable <= lower) break;
    tax += (Math.min(taxable, upTo) - lower) * rate;
    lower = upTo;
  }
  return tax;
}

export const nyStateTax = (income: number, f: FilingStatus) => progressive(Math.max(0, income - NY_STD[f]), NY_STATE[f]);
export const nycTax = (income: number, f: FilingStatus) => progressive(Math.max(0, income - NY_STD[f]), NYC_CITY[f]);
export const njTax = (income: number, f: FilingStatus) => progressive(Math.max(0, income - NJ_EXEMPTION[f]), NJ[f]);

export interface TaxBreakdown {
  total: number;
  parts: { label: string; amount: number }[];
}

/**
 * Annual state + local income tax for a household living in `home` and working in `workState`.
 * Cross-border rule of thumb: you pay the work state on that income, and your home state
 * credits it back up to its own tax — so you owe roughly max(homeTax, workTax), plus any
 * resident city tax (NYC/Yonkers), which is never credited away.
 */
export function annualIncomeTax(income: number, filing: FilingStatus, home: TaxJurisdiction, workState: 'NY' | 'NJ' | 'HOME'): TaxBreakdown {
  const ny = nyStateTax(income, filing);
  const nj = njTax(income, filing);
  const parts: { label: string; amount: number }[] = [];

  if (home === 'NJ') {
    if (workState === 'NY') {
      parts.push({ label: 'NY non-resident tax', amount: ny });
      if (nj > ny) parts.push({ label: 'NJ tax after credit', amount: nj - ny });
    } else {
      parts.push({ label: 'NJ income tax', amount: nj });
    }
  } else {
    // NY resident (NYC, Yonkers or elsewhere in NY)
    if (workState === 'NJ') {
      parts.push({ label: 'NJ non-resident tax', amount: nj });
      if (ny > nj) parts.push({ label: 'NY tax after credit', amount: ny - nj });
    } else {
      parts.push({ label: 'NY State income tax', amount: ny });
    }
    if (home === 'NYC') parts.push({ label: 'NYC resident income tax', amount: nycTax(income, filing) });
    if (home === 'YONKERS') parts.push({ label: 'Yonkers resident surcharge', amount: ny * YONKERS_SURCHARGE });
  }
  return { total: parts.reduce((s, p) => s + p.amount, 0), parts };
}

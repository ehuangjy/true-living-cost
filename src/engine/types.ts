import type { HubId } from '../data/hubs';
import type { TaxJurisdiction, UnitSize } from '../data/areas';

export type FilingStatus = 'single' | 'married';

export interface Household {
  income: number;
  filing: FilingStatus;
  workHub: HubId;
  officeDaysPerWeek: number;
  /** Extra non-commute transit trips per week (errands, social). */
  otherTripsPerWeek: number;
  unitSize: UnitSize;
  /** Do you have a car now? Default for every place; each place can override. */
  hasCar: boolean;
  /** When a place has a car, use it to commute. */
  driveToWork: boolean;
  carPayment: number;
  /** Gas + maintenance + registration, monthly. */
  carRunning: number;
  /** Groceries, household goods, dining — monthly, at NYC-average prices. */
  everydaySpend: number;
  /** How long you'd stay; fractions allowed (0.25 = a 3-month summer). */
  yearsStaying: number;
  /** Moving to the area: every option, the starting point included, carries moving costs. */
  newcomer?: boolean;
  /** Nights out a month: a trip into Midtown and the trip home after midnight. */
  nightsOutPerMonth?: number;
  valueOfTime: number;
  countTimeAsMoney: boolean;
}

/** Every number that feeds a scenario. Defaults come from an area, users can override any of them. */
export interface ScenarioInputs {
  /** Whether you'd keep a car living here (defaults: yes if you have one now, or if the area is car-dependent). */
  hasCar: boolean;
  rent: number;
  utilities: number;
  laundry: number;
  renterInsurance: number;
  carInsurance: number;
  parking: number;
  commuteMinutes: number;
  oneWayFare: number;
  passMonthly: number;
  passCovers: number;
  omny: boolean;
  tax: TaxJurisdiction;
  salesTax: number;
  priceIndex: number;
  crimeIndex: number;
  securityExtras: number;
  movingCost: number;
  brokerFee: number;
  driveToll: number;
}

export interface Scenario {
  id: string;
  label: string;
  areaId: string;
  isCurrent: boolean;
  /** Apartment size for this place, when it differs from the household's target (e.g. your current, smaller home). */
  unitSize?: UnitSize;
  overrides: Partial<ScenarioInputs>;
}

export type Category = 'housing' | 'transport' | 'taxes' | 'living' | 'safety' | 'oneTime';

/** Display/stack order: housing first so "rent vs everything else" reads left to right. */
export const CATEGORIES: Category[] = ['housing', 'transport', 'taxes', 'living', 'safety', 'oneTime'];

export const CATEGORY_LABEL: Record<Category, string> = {
  housing: 'Housing',
  transport: 'Transportation',
  taxes: 'State & city income tax',
  living: 'Everyday living',
  safety: 'Safety & security',
  oneTime: 'Moving & fees (spread out)',
};

export interface LineItem {
  category: Category;
  label: string;
  monthly: number;
}

export interface ScenarioResult {
  scenario: Scenario;
  inputs: ScenarioInputs;
  items: LineItem[];
  byCategory: Record<Category, number>;
  /** Cash cost per month (excludes time unless household.countTimeAsMoney). */
  monthly: number;
  commuteHoursPerMonth: number;
  timeValueMonthly: number;
  oneTimeTotal: number;
}

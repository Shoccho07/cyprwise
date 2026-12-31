import type { SourceId } from './sources'

export type City = 'limassol' | 'nicosia' | 'larnaca' | 'paphos'
export type HomeType = 'apartment' | 'house'
export type HouseholdSize = 'single' | 'couple' | 'family'
export type ExpenseId = 'groceries' | 'transport' | 'utilities' | 'other'

export const CITY_NAMES: Record<City, string> = {
  limassol: 'Limassol',
  nicosia: 'Nicosia',
  larnaca: 'Larnaca',
  paphos: 'Paphos',
}
export const CITIES = Object.keys(CITY_NAMES) as City[]

export type Quality = 'listings' | 'official' | 'published' | 'illustrative'
export const QUALITY_LABEL: Record<Quality, string> = {
  listings: 'Average of listings',
  official: 'Official statistics',
  published: 'Published prices',
  illustrative: 'Our illustrative estimate',
}

export interface Benchmark {
  quality: Quality
  source: SourceId | null
  collected: string
  limitation: string
}

/** Average monthly asking rent on Bazaraki, all sizes, January to August 2026. */
export const RENTS: Record<City, Record<HomeType, number>> = {
  limassol: { apartment: 1716, house: 2134 },
  nicosia: { apartment: 734, house: 1291 },
  larnaca: { apartment: 905, house: 1672 },
  paphos: { apartment: 1131, house: 2367 },
}

/** Household Budget Survey 2023: average yearly spending of an urban household, and shares of the total. */
export const SURVEY = { urbanHousehold: 44_548, housing: 0.275, food: 0.145, transport: 0.116 } as const

/** Everything except housing, per month, for the average urban household. */
export const AVERAGE_MONTHLY = (SURVEY.urbanHousehold * (1 - SURVEY.housing)) / 12

/** Our scaling for smaller households: 1 for the first adult, 0.5 for the second, 0.3 for each child. */
export const HOUSEHOLD_SCALE: Record<HouseholdSize, number> = { single: 1 / 2.1, couple: 1.5 / 2.1, family: 1 }

/** Our estimate for electricity, water and internet. The survey counts these under housing. */
export const UTILITIES: Record<HouseholdSize, number> = { single: 150, couple: 190, family: 260 }

/** Shares of spending without housing. Adds up to 1. */
export const EXPENSE_SPLIT: Record<Exclude<ExpenseId, 'utilities'>, number> = {
  groceries: SURVEY.food / (1 - SURVEY.housing),
  transport: SURVEY.transport / (1 - SURVEY.housing),
  other: 1 - (SURVEY.food + SURVEY.transport) / (1 - SURVEY.housing),
}

export const EXPENSE_NAMES: Record<ExpenseId, string> = {
  groceries: 'Groceries',
  transport: 'Transport',
  utilities: 'Electricity, water and internet',
  other: 'Eating out, leisure and everything else',
}
export const EXPENSE_IDS = Object.keys(EXPENSE_NAMES) as ExpenseId[]

export interface SchoolFee {
  low: number
  high: number
  basis: string
  source: SourceId
}

/** Yearly tuition for 2026/27 at one named school in each city. */
export const SCHOOL_FEES: Record<City, SchoolFee> = {
  limassol: { low: 7500, high: 12600, basis: "Foley's School", source: 'atlas-schools' },
  nicosia: { low: 9550, high: 9550, basis: 'The English School', source: 'atlas-schools' },
  larnaca: { low: 4130, high: 7470, basis: 'American Academy Larnaca', source: 'smeu-schools' },
  paphos: { low: 4815, high: 9515, basis: 'International School of Paphos', source: 'atlas-schools' },
}

export const BENCHMARKS: Record<'rent' | 'spending' | 'scale' | 'utilities' | 'school', Benchmark> = {
  rent: {
    quality: 'listings',
    source: 'bazaraki-rents',
    collected: 'January to August 2026',
    limitation: 'Average asking rent for homes of all sizes. A one-bedroom flat usually costs less, and a large or new one costs more.',
  },
  spending: {
    quality: 'official',
    source: 'cystat-hbs',
    collected: '2023',
    limitation:
      'Average spending of an urban household, without housing. The survey is not split by city and is not adjusted for later price rises. We use it for a family of four, although the average household is smaller.',
  },
  scale: {
    quality: 'illustrative',
    source: null,
    collected: 'December 2026',
    limitation: 'We scale the survey average down: 48% of it for one person and 71% for a couple.',
  },
  utilities: {
    quality: 'illustrative',
    source: null,
    collected: 'December 2026',
    limitation: 'Our own estimate. Air conditioning can make summer and winter bills much higher.',
  },
  school: {
    quality: 'published',
    source: 'atlas-schools',
    collected: '2026/27 school year',
    limitation: 'Midpoint of tuition at one school per city. Fees vary widely by school and age, and exclude extras.',
  },
}

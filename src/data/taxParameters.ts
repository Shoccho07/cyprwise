/**
 * Every number used by the calculation engines lives here, once.
 * `taxRules.ts` describes these numbers in words and links each one to its source,
 * and reads the values from this file so text and calculations cannot drift apart.
 */

export type TaxYear = 2026 | 2027
export const TAX_YEARS: readonly TaxYear[] = [2026, 2027]

/** Date on which the sources were last read. */
export const LAST_VERIFIED = '2026-12-30'

export interface TaxBand {
  /** Upper edge of the band, or null for the top band. */
  upTo: number | null
  rate: number
}

export interface TaxParameters {
  year: TaxYear
  incomeTaxBands: readonly TaxBand[]
  socialInsurance: { employeeRate: number; monthlyCeiling: number; annualCeiling: number }
  gesy: { rate: number; annualCap: number }
}

/** Income Tax Law as amended by the reform published on 31 December 2025. */
const BANDS_FROM_2026: readonly TaxBand[] = [
  { upTo: 22_000, rate: 0 },
  { upTo: 32_000, rate: 0.2 },
  { upTo: 42_000, rate: 0.25 },
  { upTo: 72_000, rate: 0.3 },
  { upTo: null, rate: 0.35 },
]

export const TAX_PARAMETERS: Record<TaxYear, TaxParameters> = {
  2026: {
    year: 2026,
    incomeTaxBands: BANDS_FROM_2026,
    socialInsurance: { employeeRate: 0.088, monthlyCeiling: 5_742, annualCeiling: 68_904 },
    gesy: { rate: 0.0265, annualCap: 180_000 },
  },
  2027: {
    year: 2027,
    incomeTaxBands: BANDS_FROM_2026,
    socialInsurance: { employeeRate: 0.088, monthlyCeiling: 6_084, annualCeiling: 73_008 },
    gesy: { rate: 0.0265, annualCap: 180_000 },
  },
}

/** Paid by the employer on top of gross pay. The first three stop at the Social Insurance ceiling. */
export const EMPLOYER = {
  socialInsurance: 0.088,
  redundancyFund: 0.012,
  trainingFund: 0.005,
  socialCohesion: 0.02,
  gesy: 0.029,
} as const

/** Limits on contributions and premiums that reduce taxable income. */
export const CONTRIBUTION_LIMITS = {
  /** Social Insurance, GESY, pension, medical and life premiums together. */
  sharedCapShareOfIncome: 0.2,
  pensionShareOfPay: 0.1,
  medicalFundShareOfIncome: 0.02,
  lifePremiumShareOfSumInsured: 0.07,
} as const

export const FAMILY_DEDUCTIONS = {
  firstChild: 1_000,
  secondChild: 1_250,
  furtherChild: 1_500,
  singleParentMultiplier: 2,
  housingMax: 2_000,
  energyMax: 1_000,
  homeInsuranceMax: 500,
  incomeLimits: {
    single: 40_000,
    familyUpToTwoChildren: 100_000,
    familyThreeOrFourChildren: 150_000,
    familyFiveOrMoreChildren: 200_000,
  },
} as const

export const EXEMPTIONS = {
  fifty: {
    rate: 0.5,
    minimumPay: 55_000,
    durationYears: 17,
    nonResidentYears: 15,
    earliestStart: '2022-01-01',
    /** Starts before this date may keep the older ten-year test. */
    transitionalStartBefore: '2023-06-30',
  },
  twenty: {
    rate: 0.2,
    cap: 8_550,
    durationYears: 7,
    yearsEmployedAbroad: 3,
    startAfter: '2022-07-26',
    startUntil: '2027-12-31',
  },
  twentyFive: {
    rate: 0.25,
    cap: 25_000,
    minimumPay: 30_000,
    durationYears: 7,
    nonResidentYears: 7,
    monthsAbroadWithDegree: 36,
    monthsAbroadWithoutDegree: 84,
    startAfter: '2025-01-01',
  },
} as const

export const COMPANY_TAX = {
  rateFrom2026: 0.15,
  rateBefore2026: 0.125,
} as const

/** Special Defence Contribution. Applies to people who are resident AND domiciled. */
export const SDC = {
  dividendsProfitsFrom2026: 0.05,
  dividendsProfitsBefore2026: 0.17,
  bankInterest: 0.17,
  governmentBondInterest: 0.03,
} as const

export const RENTAL = {
  /** Flat deduction from gross rent on buildings before income tax. */
  buildingDeduction: 0.2,
} as const

export const DOMICILE = {
  windowYears: 20,
  deemedDomicileAfterYears: 17,
  extensionFeePerPeriod: 250_000,
  extensionPeriodYears: 5,
  extensionMaxPeriods: 2,
} as const

export const RESIDENCY = {
  /** "More than 183 days" means 184 or more. */
  fullYearDays: 184,
  shortStayDays: 60,
  otherCountryMaxDays: 183,
} as const

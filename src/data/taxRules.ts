import type { SourceId } from './sources'
import {
  COMPANY_TAX,
  CONTRIBUTION_LIMITS,
  DOMICILE,
  EMPLOYER,
  EXEMPTIONS,
  FAMILY_DEDUCTIONS,
  LAST_VERIFIED,
  RENTAL,
  RESIDENCY,
  SDC,
  TAX_PARAMETERS,
  type TaxYear,
} from './taxParameters'

export type VerificationStatus =
  | 'ENACTED_AND_VERIFIED'
  | 'OFFICIAL_GUIDANCE'
  | 'ANNOUNCED_NOT_ENACTED'
  | 'PROFESSIONAL_INTERPRETATION'
  | 'REQUIRES_VERIFICATION'

export const STATUS_INFO: Record<VerificationStatus, { label: string; meaning: string }> = {
  ENACTED_AND_VERIFIED: {
    label: 'In law, checked',
    meaning:
      'The rule is in published law. We checked the figure against the consolidated law or against at least one full professional analysis of the enacted text.',
  },
  OFFICIAL_GUIDANCE: {
    label: 'Official guidance',
    meaning: 'The figure comes from a government notice, form or guide.',
  },
  ANNOUNCED_NOT_ENACTED: {
    label: 'Announced, not law',
    meaning: 'Proposed or announced, but not yet passed. Never used in a calculation.',
  },
  PROFESSIONAL_INTERPRETATION: {
    label: 'Professional reading',
    meaning: 'Based on how professional firms read the law, or on a stated assumption of ours.',
  },
  REQUIRES_VERIFICATION: {
    label: 'Needs checking',
    meaning: 'Sources disagree or are incomplete. We use the more cautious figure and say so.',
  },
}

export type IncomeType =
  | 'employment'
  | 'dividends'
  | 'interest'
  | 'rent'
  | 'company profit'
  | 'residence status'
  | 'all income'

export interface TaxRule {
  id: string
  title: string
  description: string
  taxYears: readonly TaxYear[]
  incomeType: IncomeType
  /** Rate or threshold, ready to display. */
  value: string
  eligibility: readonly string[]
  exceptions: readonly string[]
  effectiveFrom: string
  /** First entry is the primary source. */
  sources: readonly [SourceId, ...SourceId[]]
  verifiedOn: string
  status: VerificationStatus
  note?: string
}

const eur = (n: number) => `€${n.toLocaleString('en-GB')}`
const pct = (n: number) => `${Number((n * 100).toFixed(2))}%`
const BOTH: readonly TaxYear[] = [2026, 2027]

const bands = TAX_PARAMETERS[2026].incomeTaxBands
const bandText = bands
  .map((band, i) => {
    const from = i === 0 ? 0 : (bands[i - 1]?.upTo ?? 0)
    return band.upTo === null ? `${pct(band.rate)} above ${eur(from)}` : `${pct(band.rate)} to ${eur(band.upTo)}`
  })
  .join(', ')

const { fifty, twenty, twentyFive } = EXEMPTIONS

export const TAX_RULES: readonly TaxRule[] = [
  {
    id: 'pit-bands',
    title: 'Personal income tax bands',
    description: 'Progressive rates on taxable income. Each rate applies only to the slice of income inside its band.',
    taxYears: BOTH,
    incomeType: 'all income',
    value: bandText,
    eligibility: ['Individuals with income taxable in Cyprus'],
    exceptions: ['Dividends and most interest received by individuals are exempt from income tax'],
    effectiveFrom: '2026-01-01',
    sources: ['kpmg-reform', 'pwc-dtu', 'td-guide-2026'],
    verifiedOn: LAST_VERIFIED,
    status: 'ENACTED_AND_VERIFIED',
    note: 'We found no enacted change to these bands for 2027, so the same bands are used for both years.',
  },
  {
    id: 'si-rate',
    title: 'Social Insurance, employee rate',
    description: 'Deducted from gross pay up to the yearly ceiling. The employer pays a matching rate on top.',
    taxYears: BOTH,
    incomeType: 'employment',
    value: pct(TAX_PARAMETERS[2026].socialInsurance.employeeRate),
    eligibility: ['Employees insured in Cyprus'],
    exceptions: ['People who stay insured abroad under an A1 certificate or a social security agreement'],
    effectiveFrom: '2024-01-01',
    sources: ['pwc-other'],
    verifiedOn: LAST_VERIFIED,
    status: 'ENACTED_AND_VERIFIED',
    note: 'The rate is set for five years from 2024, so the next scheduled rise is in 2029.',
  },
  {
    id: 'employer-costs',
    title: 'Employer contributions',
    description: 'What a company pays on top of gross salary. It matters when you choose between a salary and a dividend.',
    taxYears: BOTH,
    incomeType: 'employment',
    value: `Social Insurance ${pct(EMPLOYER.socialInsurance)}, Redundancy Fund ${pct(EMPLOYER.redundancyFund)}, training levy ${pct(EMPLOYER.trainingFund)}, Social Cohesion Fund ${pct(EMPLOYER.socialCohesion)}, GESY ${pct(EMPLOYER.gesy)}`,
    eligibility: ['Employers in Cyprus, including a company that employs its owner'],
    exceptions: [
      'The Social Cohesion Fund has no ceiling, and GESY stops at €180,000',
      'The Central Holiday Fund, 8% or more, applies unless the employer is exempt. We leave it out',
    ],
    effectiveFrom: '2024-01-01',
    sources: ['ucy-payroll', 'andersen-2026', 'kpmg-si-2026'],
    verifiedOn: '2026-12-31',
    status: 'PROFESSIONAL_INTERPRETATION',
    note: 'Rates are for 2026. We found no announced change for 2027, so we use them for both years with the 2027 ceiling.',
  },
  {
    id: 'si-ceiling-2026',
    title: 'Social Insurance ceiling, 2026',
    description: 'Pay above this amount does not attract Social Insurance.',
    taxYears: [2026],
    incomeType: 'employment',
    value: `${eur(5742)} a month, ${eur(68904)} a year`,
    eligibility: ['Employees insured in Cyprus'],
    exceptions: [],
    effectiveFrom: '2026-01-01',
    sources: ['pwc-other', 'andersen-2027'],
    verifiedOn: LAST_VERIFIED,
    status: 'OFFICIAL_GUIDANCE',
  },
  {
    id: 'si-ceiling-2027',
    title: 'Social Insurance ceiling, 2027',
    description: 'Pay above this amount does not attract Social Insurance.',
    taxYears: [2027],
    incomeType: 'employment',
    value: `${eur(6084)} a month, ${eur(73008)} a year`,
    eligibility: ['Employees insured in Cyprus'],
    exceptions: ['Weekly-paid employees: €1,404 a week from 4 January 2027'],
    effectiveFrom: '2027-01-01',
    sources: ['ccci-2027', 'andersen-2027'],
    verifiedOn: LAST_VERIFIED,
    status: 'OFFICIAL_GUIDANCE',
    note: 'Announced by the Social Insurance Services in December 2026. We read it through the Chamber of Commerce and professional firms.',
  },
  {
    id: 'gesy',
    title: 'GESY health contribution',
    description:
      'The General Healthcare System contribution on pay, dividends, interest and rent. Non-dom status does not remove it.',
    taxYears: BOTH,
    incomeType: 'all income',
    value: `${pct(0.0265)} on income up to ${eur(180000)} a year`,
    eligibility: ['Employees, and residents with dividends, interest or rent'],
    exceptions: ['Self-employed people pay 4% on that income, which this site does not calculate'],
    effectiveFrom: '2020-03-01',
    sources: ['pwc-other', 'td-rent'],
    verifiedOn: LAST_VERIFIED,
    status: 'ENACTED_AND_VERIFIED',
    note: 'On rent, the contribution applies to the gross amount before any deduction.',
  },
  {
    id: 'exemption-50',
    title: '50% exemption for first employment',
    description: 'Half of the pay from employment in Cyprus is exempt from income tax. Article 8(23A).',
    taxYears: BOTH,
    incomeType: 'employment',
    value: `${pct(fifty.rate)} of pay above ${eur(fifty.minimumPay)} a year, for up to ${fifty.durationYears} tax years, if you were not a Cyprus tax resident for the ${fifty.nonResidentYears} tax years before starting`,
    eligibility: [
      `Not tax resident in Cyprus for at least ${fifty.nonResidentYears} consecutive tax years before starting`,
      'No employment in Cyprus during those years',
      `Pay above ${eur(fifty.minimumPay)} in the first or second year of employment, and in each year claimed`,
      'Employment began on or after 1 January 2022',
    ],
    exceptions: [
      'People who began before 30 June 2023 and met the older ten-year test may keep the exemption for that first job',
      'People already employed in Cyprus before 2022 can qualify through transitional rules',
      'A year in which pay drops below the threshold is not exempt',
    ],
    effectiveFrom: '2022-01-01',
    sources: ['kpmg-50', 'cylaw-itl'],
    verifiedOn: LAST_VERIFIED,
    status: 'ENACTED_AND_VERIFIED',
  },
  {
    id: 'exemption-20',
    title: '20% exemption for first employment',
    description: 'A smaller exemption for new arrivals who do not get the 50% exemption. Article 8(21A).',
    taxYears: BOTH,
    incomeType: 'employment',
    value: `The lower of ${pct(twenty.rate)} of pay or ${eur(twenty.cap)} a year, for ${twenty.durationYears} tax years`,
    eligibility: [
      `Employed outside Cyprus by a non-Cypriot employer for ${twenty.yearsEmployedAbroad} consecutive years before starting`,
      'First employment in Cyprus, starting after 26 July 2022 and by the end of 2027',
    ],
    exceptions: [
      'Starts in the tax year after the one in which employment begins',
      'Not available to someone who receives the 50% exemption',
    ],
    effectiveFrom: '2022-07-26',
    sources: ['cylaw-itl', 'deloitte-20'],
    verifiedOn: LAST_VERIFIED,
    status: 'ENACTED_AND_VERIFIED',
    note: 'The end date for new starts comes from a consolidated text that did not yet include the 2025 amendments. Confirm it if you start in 2027 or later.',
  },
  {
    id: 'exemption-25',
    title: '25% exemption for people returning to Cyprus',
    description: 'For former residents who come back to work, known as “Minds in Cyprus”. Article 8(21B).',
    taxYears: BOTH,
    incomeType: 'employment',
    value: `${pct(twentyFive.rate)} of pay, up to ${eur(twentyFive.cap)} a year, for ${twentyFive.durationYears} years`,
    eligibility: [
      'Was tax resident in Cyprus at some point in the past',
      `Not tax resident for at least ${twentyFive.nonResidentYears} consecutive years before starting work`,
      `Worked full time abroad for ${twentyFive.monthsAbroadWithDegree} of the previous 84 months with a degree, or all 84 without one`,
      `Pay above ${eur(twentyFive.minimumPay)} a year while claiming`,
      'Work in Cyprus began after 1 January 2025',
    ],
    exceptions: ['Must be a Cyprus tax resident, except in the year work begins'],
    effectiveFrom: '2025-01-01',
    sources: ['kpmg-25'],
    verifiedOn: LAST_VERIFIED,
    status: 'ENACTED_AND_VERIFIED',
    note: 'Published in the Official Gazette on 6 March 2026, with effect from 1 January 2025.',
  },
  {
    id: 'exemption-combination',
    title: 'Using more than one exemption',
    description: 'We apply one exemption at a time and never add them together.',
    taxYears: BOTH,
    incomeType: 'employment',
    value: 'One exemption per calculation',
    eligibility: [],
    exceptions: [],
    effectiveFrom: '2022-07-26',
    sources: ['deloitte-20', 'kpmg-25'],
    verifiedOn: LAST_VERIFIED,
    status: 'PROFESSIONAL_INTERPRETATION',
    note: 'The law bars combining 20% with 50%. For the 25% exemption, our sources do not say, so we take the cautious view.',
  },
  {
    id: 'contributions-cap',
    title: 'Limit on contributions that reduce taxable income',
    description:
      'Social Insurance, GESY, pension or provident fund, medical fund and life insurance payments reduce taxable income, up to a shared limit.',
    taxYears: BOTH,
    incomeType: 'employment',
    value: `${pct(CONTRIBUTION_LIMITS.sharedCapShareOfIncome)} of chargeable income in total. Pension ${pct(CONTRIBUTION_LIMITS.pensionShareOfPay)} of pay, medical fund ${pct(CONTRIBUTION_LIMITS.medicalFundShareOfIncome)} of income, life premium ${pct(CONTRIBUTION_LIMITS.lifePremiumShareOfSumInsured)} of the sum insured`,
    eligibility: ['Approved funds and qualifying policies'],
    exceptions: [],
    effectiveFrom: '2026-01-01',
    sources: ['pwc-deductions', 'kpmg-reform'],
    verifiedOn: LAST_VERIFIED,
    status: 'PROFESSIONAL_INTERPRETATION',
    note: 'We measure the limit against income after any new-arrival exemption and before personal deductions. That lowers the deduction for some people on the 50% exemption.',
  },
  {
    id: 'family-children',
    title: 'Deduction for dependent children',
    description: 'Each parent deducts an amount per dependent child, including students up to age 24.',
    taxYears: BOTH,
    incomeType: 'all income',
    value: `${eur(FAMILY_DEDUCTIONS.firstChild)} for the first child, ${eur(FAMILY_DEDUCTIONS.secondChild)} for the second, ${eur(FAMILY_DEDUCTIONS.furtherChild)} for each further child, per parent`,
    eligibility: ['Family income within the limit', 'Tax returns filed on time', 'Both partners agree to share tax information'],
    exceptions: ['Doubled for a single parent or a parent with full custody'],
    effectiveFrom: '2026-01-01',
    sources: ['td-guide-2026', 'pwc-deductions', 'kpmg-reform'],
    verifiedOn: LAST_VERIFIED,
    status: 'ENACTED_AND_VERIFIED',
  },
  {
    id: 'family-income-limits',
    title: 'Family income limits for the new deductions',
    description: 'Total gross family income above the limit removes the child, housing and energy deductions.',
    taxYears: BOTH,
    incomeType: 'all income',
    value: `${eur(40000)} single, ${eur(100000)} family with up to 2 children, ${eur(150000)} with 3 or 4, ${eur(200000)} with 5 or more`,
    eligibility: [],
    exceptions: ['Home insurance is not listed as income-tested in our sources'],
    effectiveFrom: '2026-01-01',
    sources: ['pwc-deductions', 'kpmg-reform', 'td-guide-2026'],
    verifiedOn: LAST_VERIFIED,
    status: 'ENACTED_AND_VERIFIED',
  },
  {
    id: 'housing',
    title: 'Deduction for rent or mortgage interest',
    description: 'For the main home in Cyprus. Rent and mortgage interest share one limit.',
    taxYears: BOTH,
    incomeType: 'all income',
    value: `Up to ${eur(FAMILY_DEDUCTIONS.housingMax)} per person`,
    eligibility: ['Family income within the limit', 'Rent paid electronically', 'For a mortgage: a performing loan on a home you own'],
    exceptions: ['Government housing grants reduce the deduction'],
    effectiveFrom: '2026-01-01',
    sources: ['td-59', 'td-guide-2026', 'kpmg-reform'],
    verifiedOn: LAST_VERIFIED,
    status: 'ENACTED_AND_VERIFIED',
    note: 'KPMG reports that the electronic payment condition applies from 1 July 2026.',
  },
  {
    id: 'energy',
    title: 'Deduction for energy upgrades and electric vehicles',
    description: 'For energy efficiency work and renewables at the main home, or an electric vehicle registered in Cyprus.',
    taxYears: BOTH,
    incomeType: 'all income',
    value: `Up to ${eur(FAMILY_DEDUCTIONS.energyMax)} per person`,
    eligibility: ['Family income within the limit', 'Expenditure net of any grant'],
    exceptions: ['Unused amounts can be carried forward for four years'],
    effectiveFrom: '2026-01-01',
    sources: ['pwc-deductions', 'kpmg-reform'],
    verifiedOn: LAST_VERIFIED,
    status: 'REQUIRES_VERIFICATION',
    note: 'KPMG reads the limit as €1,000 for each type of spending. PwC lists one €1,000 limit. We use one combined limit.',
  },
  {
    id: 'home-insurance',
    title: 'Deduction for home insurance',
    description: 'For cover against natural disasters.',
    taxYears: BOTH,
    incomeType: 'all income',
    value: `Up to ${eur(FAMILY_DEDUCTIONS.homeInsuranceMax)} per person`,
    eligibility: [],
    exceptions: [],
    effectiveFrom: '2026-01-01',
    sources: ['pwc-deductions', 'pwc-dtu'],
    verifiedOn: LAST_VERIFIED,
    status: 'PROFESSIONAL_INTERPRETATION',
  },
  {
    id: 'corporate-tax',
    title: 'Corporate income tax',
    description: 'Charged on taxable company profit before any dividend is paid.',
    taxYears: BOTH,
    incomeType: 'company profit',
    value: `${pct(COMPANY_TAX.rateFrom2026)} on profits from 2026, ${pct(COMPANY_TAX.rateBefore2026)} on earlier profits`,
    eligibility: ['Cyprus tax resident companies'],
    exceptions: ['Special rates and reliefs, such as the intellectual property regime, are not included here'],
    effectiveFrom: '2026-01-01',
    sources: ['kpmg-reform', 'ey-reform', 'pwc-dtu'],
    verifiedOn: LAST_VERIFIED,
    status: 'ENACTED_AND_VERIFIED',
  },
  {
    id: 'sdc-dividends',
    title: 'Special Defence Contribution on dividends',
    description: 'Paid by people who are both tax resident and domiciled in Cyprus. The rate depends on when the profit was earned.',
    taxYears: BOTH,
    incomeType: 'dividends',
    value: `Domiciled residents: ${pct(SDC.dividendsProfitsFrom2026)} on profits from 2026, ${pct(SDC.dividendsProfitsBefore2026)} on earlier profits. Non-doms: 0%`,
    eligibility: ['Cyprus tax resident and domiciled individuals'],
    exceptions: [
      'Non-domiciled residents and non-residents do not pay it',
      'Pre-2026 profits paid out after 31 December 2031 fall to 5%',
    ],
    effectiveFrom: '2026-01-01',
    sources: ['kpmg-reform', 'pwc-dtu', 'ey-reform'],
    verifiedOn: LAST_VERIFIED,
    status: 'ENACTED_AND_VERIFIED',
  },
  {
    id: 'deemed-distribution',
    title: 'Deemed dividends on undistributed profit',
    description: 'Abolished for profits from 2026. It still reaches profits of 2024 and 2025 that stay in the company.',
    taxYears: BOTH,
    incomeType: 'dividends',
    value: '17% on 70% of undistributed 2024 profits (31 December 2026) and 2025 profits (31 December 2027)',
    eligibility: ['Shares held by resident and domiciled individuals'],
    exceptions: ['Not relevant to non-domiciled shareholders'],
    effectiveFrom: '2026-01-01',
    sources: ['kpmg-reform', 'pwc-dtu'],
    verifiedOn: LAST_VERIFIED,
    status: 'ENACTED_AND_VERIFIED',
    note: 'Shown as a warning. The simulator does not calculate it.',
  },
  {
    id: 'sdc-interest',
    title: 'Special Defence Contribution on interest',
    description: 'Paid by people who are both tax resident and domiciled in Cyprus. Interest is exempt from their income tax.',
    taxYears: BOTH,
    incomeType: 'interest',
    value: `${pct(SDC.bankInterest)} on bank interest, ${pct(SDC.governmentBondInterest)} on Cyprus and EU government bonds`,
    eligibility: ['Cyprus tax resident and domiciled individuals'],
    exceptions: ['Non-domiciled residents do not pay it', 'Listed corporate bonds also attract 3%'],
    effectiveFrom: '2026-01-01',
    sources: ['kpmg-reform'],
    verifiedOn: LAST_VERIFIED,
    status: 'ENACTED_AND_VERIFIED',
  },
  {
    id: 'rental',
    title: 'Tax on rental income',
    description: 'Rent is added to other taxable income. The Special Defence Contribution on rent ended on 1 January 2026.',
    taxYears: BOTH,
    incomeType: 'rent',
    value: `Income tax bands on rent after a ${pct(RENTAL.buildingDeduction)} deduction for buildings`,
    eligibility: ['Individuals who own the property directly'],
    exceptions: ['Loan interest and capital allowances can reduce the taxable amount further, and are not included here'],
    effectiveFrom: '2026-01-01',
    sources: ['td-rent', 'td-59', 'kpmg-reform'],
    verifiedOn: LAST_VERIFIED,
    status: 'OFFICIAL_GUIDANCE',
  },
  {
    id: 'non-dom',
    title: 'Non-domiciled status',
    description: 'A tax resident without a Cyprus domicile does not pay the Special Defence Contribution.',
    taxYears: BOTH,
    incomeType: 'residence status',
    value: `Until resident for ${DOMICILE.deemedDomicileAfterYears} of the previous ${DOMICILE.windowYears} tax years`,
    eligibility: ['Domicile of origin outside Cyprus', 'A declaration to the Tax Department'],
    exceptions: [
      `After that, up to ${DOMICILE.extensionMaxPeriods} extensions of ${DOMICILE.extensionPeriodYears} years, at ${eur(DOMICILE.extensionFeePerPeriod)} each`,
      'People with a Cyprus domicile of origin can qualify only after a long absence',
    ],
    effectiveFrom: '2026-01-01',
    sources: ['kpmg-reform', 'pwc-dtu'],
    verifiedOn: LAST_VERIFIED,
    status: 'ENACTED_AND_VERIFIED',
    note: 'KPMG and PwC describe the extension fee differently (€50,000 a year paid at once, or €250,000 upfront). The total is the same.',
  },
  {
    id: 'residency-183',
    title: '183-day tax residency rule',
    description: 'Presence in Cyprus alone is enough, with no other condition.',
    taxYears: BOTH,
    incomeType: 'residence status',
    value: `More than 183 days in the calendar year, so ${RESIDENCY.fullYearDays} or more`,
    eligibility: [],
    exceptions: ['A tax treaty can decide which country has priority if two countries claim you'],
    effectiveFrom: '2003-01-01',
    sources: ['cylaw-itl'],
    verifiedOn: LAST_VERIFIED,
    status: 'ENACTED_AND_VERIFIED',
  },
  {
    id: 'residency-60',
    title: '60-day tax residency rule',
    description: 'A shorter route for people with real ties to Cyprus. All four conditions must be met in the same tax year.',
    taxYears: BOTH,
    incomeType: 'residence status',
    value: `At least ${RESIDENCY.shortStayDays} days in Cyprus, no more than ${RESIDENCY.otherCountryMaxDays} days in any other single country, a permanent home here, and a job, business or company office here`,
    eligibility: [
      'A business, a job or a company office in Cyprus during the year',
      'A permanent home in Cyprus, owned or rented',
    ],
    exceptions: ['If the business, job or office ends during the year, the rule does not apply for that year'],
    effectiveFrom: '2026-01-01',
    sources: ['cylaw-itl', 'kpmg-reform', 'pwc-dtu'],
    verifiedOn: LAST_VERIFIED,
    status: 'ENACTED_AND_VERIFIED',
    note: 'From 2026 it no longer matters under Cyprus law whether another country also treats you as tax resident.',
  },
  {
    id: 'day-counting',
    title: 'How days are counted',
    description: 'The law sets four rules for travel days.',
    taxYears: BOTH,
    incomeType: 'residence status',
    value: 'Arrival day counts in Cyprus. Departure day counts outside.',
    eligibility: [],
    exceptions: [
      'Arriving and leaving on the same day counts as one day in Cyprus',
      'Leaving and returning on the same day counts as one day outside Cyprus',
    ],
    effectiveFrom: '2003-01-01',
    sources: ['cylaw-itl'],
    verifiedOn: LAST_VERIFIED,
    status: 'ENACTED_AND_VERIFIED',
  },
  {
    id: 'filing',
    title: 'Personal tax return',
    description: 'Most residents must file a return, even without tax to pay.',
    taxYears: BOTH,
    incomeType: 'all income',
    value: '31 July of the following year. The 2026 return is due by 31 July 2027',
    eligibility: ['Tax residents aged 25 to 70 at the end of the year', 'Anyone else with income taxable in Cyprus'],
    exceptions: ['People who must prepare accounts file by 31 January of the second following year'],
    effectiveFrom: '2026-01-01',
    sources: ['td-guide-2026', 'pwc-dtu', 'kpmg-reform'],
    verifiedOn: LAST_VERIFIED,
    status: 'OFFICIAL_GUIDANCE',
    note: 'Sources word the upper age limit slightly differently (70 or 71).',
  },
]

export type TaxRuleId = string

export function getRule(id: TaxRuleId): TaxRule {
  const rule = TAX_RULES.find((entry) => entry.id === id)
  if (!rule) throw new Error(`Unknown tax rule: ${id}`)
  return rule
}

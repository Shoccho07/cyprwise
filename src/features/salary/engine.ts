import {
  CONTRIBUTION_LIMITS,
  EXEMPTIONS,
  FAMILY_DEDUCTIONS,
  TAX_PARAMETERS,
  type TaxBand,
  type TaxYear,
} from '../../data/taxParameters'
import { atLeastZero, toCents } from '../../utils/money'

export type ExemptionId = 'fifty' | 'twentyFive' | 'twenty'
export type Household = 'single' | 'couple' | 'singleParent'

export interface SalaryInput {
  year: TaxYear
  /** Contract pay for a full year, including a 13th salary if there is one. */
  grossAnnual: number
  payments: 12 | 13
  /** Months worked in the tax year. 12 for a full year. */
  monthsWorked?: number
  exemption: ExemptionId | 'none'
  household: Household
  children: number
  /** Income of the partner and any other family income, for the income limits only. */
  otherFamilyIncome: number
  housingCost: number
  energyCost: number
  homeInsurance: number
  pensionContribution: number
  medicalFund: number
  lifePremium: number
  lifeSumInsured: number
  donations: number
}

export interface BandResult {
  from: number
  to: number | null
  rate: number
  income: number
  tax: number
}

export interface SalaryResult {
  gross: number
  socialInsurance: number
  socialInsuranceBase: number
  gesy: number
  gesyBase: number
  exemptIncome: number
  contributionsClaimed: number
  contributionsLimit: number
  contributionsDeducted: number
  childDeduction: number
  housingDeduction: number
  energyDeduction: number
  homeInsuranceDeduction: number
  donationsDeduction: number
  familyIncome: number
  familyIncomeLimit: number
  withinFamilyIncomeLimit: boolean
  taxableIncome: number
  bands: BandResult[]
  incomeTax: number
  totalDeductions: number
  net: number
  netPerMonth: number
  netPerPayment: number
  /** Income tax as a share of gross pay. */
  effectiveTaxRate: number
  /** Everything withheld as a share of gross pay. */
  totalDeductionRate: number
  /** Rate of the band that the last euro of taxable income falls in. */
  marginalTaxRate: number
  /** What is kept from the next €100 of gross pay. */
  keepFromNext100: number
}

export function applyBands(taxableIncome: number, bands: readonly TaxBand[]): BandResult[] {
  const income = atLeastZero(taxableIncome)
  let from = 0
  return bands.map(({ upTo, rate }) => {
    const top = upTo ?? Number.POSITIVE_INFINITY
    const inBand = Math.max(0, Math.min(income, top) - from)
    const result: BandResult = { from, to: upTo, rate, income: toCents(inBand), tax: toCents(inBand * rate) }
    from = top
    return result
  })
}

export function incomeTaxOn(taxableIncome: number, year: TaxYear): number {
  const bands = applyBands(taxableIncome, TAX_PARAMETERS[year].incomeTaxBands)
  return toCents(bands.reduce((sum, band) => sum + band.tax, 0))
}

export function exemptAmount(exemption: ExemptionId | 'none', pay: number): number {
  const amount = atLeastZero(pay)
  switch (exemption) {
    case 'fifty':
      return toCents(amount * EXEMPTIONS.fifty.rate)
    case 'twentyFive':
      return toCents(Math.min(amount * EXEMPTIONS.twentyFive.rate, EXEMPTIONS.twentyFive.cap))
    case 'twenty':
      return toCents(Math.min(amount * EXEMPTIONS.twenty.rate, EXEMPTIONS.twenty.cap))
    case 'none':
      return 0
  }
}

export function familyIncomeLimit(household: Household, children: number): number {
  const limits = FAMILY_DEDUCTIONS.incomeLimits
  if (household === 'single') return limits.single
  if (children >= 5) return limits.familyFiveOrMoreChildren
  if (children >= 3) return limits.familyThreeOrFourChildren
  return limits.familyUpToTwoChildren
}

export function childDeduction(household: Household, children: number): number {
  if (household === 'single') return 0
  const count = Math.floor(atLeastZero(children))
  let total = 0
  if (count >= 1) total += FAMILY_DEDUCTIONS.firstChild
  if (count >= 2) total += FAMILY_DEDUCTIONS.secondChild
  if (count >= 3) total += (count - 2) * FAMILY_DEDUCTIONS.furtherChild
  return household === 'singleParent' ? total * FAMILY_DEDUCTIONS.singleParentMultiplier : total
}

function calculate(input: SalaryInput) {
  const rules = TAX_PARAMETERS[input.year]
  const months = Math.min(12, Math.max(0, input.monthsWorked ?? 12))
  const gross = toCents((atLeastZero(input.grossAnnual) * months) / 12)

  const socialInsuranceBase = Math.min(gross, (rules.socialInsurance.annualCeiling * months) / 12)
  const socialInsurance = toCents(socialInsuranceBase * rules.socialInsurance.employeeRate)
  const gesyBase = Math.min(gross, rules.gesy.annualCap)
  const gesy = toCents(gesyBase * rules.gesy.rate)

  const exemptIncome = exemptAmount(input.exemption, gross)
  const chargeable = gross - exemptIncome

  // Contributions: each has its own limit, then all of them share one.
  const pension = Math.min(atLeastZero(input.pensionContribution), gross * CONTRIBUTION_LIMITS.pensionShareOfPay)
  const medical = Math.min(
    atLeastZero(input.medicalFund),
    chargeable * CONTRIBUTION_LIMITS.medicalFundShareOfIncome,
  )
  const life = Math.min(
    atLeastZero(input.lifePremium),
    atLeastZero(input.lifeSumInsured) * CONTRIBUTION_LIMITS.lifePremiumShareOfSumInsured,
  )
  const contributionsClaimed = toCents(socialInsurance + gesy + pension + medical + life)
  const contributionsLimit = toCents(chargeable * CONTRIBUTION_LIMITS.sharedCapShareOfIncome)
  const contributionsDeducted = Math.min(contributionsClaimed, contributionsLimit)

  const familyIncome = toCents(
    gross + (input.household === 'single' ? 0 : atLeastZero(input.otherFamilyIncome)),
  )
  const limit = familyIncomeLimit(input.household, input.children)
  const within = familyIncome <= limit

  const children = within ? childDeduction(input.household, input.children) : 0
  const housing = within ? Math.min(atLeastZero(input.housingCost), FAMILY_DEDUCTIONS.housingMax) : 0
  const energy = within ? Math.min(atLeastZero(input.energyCost), FAMILY_DEDUCTIONS.energyMax) : 0
  const insurance = Math.min(atLeastZero(input.homeInsurance), FAMILY_DEDUCTIONS.homeInsuranceMax)
  const donations = atLeastZero(input.donations)

  const taxableIncome = toCents(
    Math.max(0, chargeable - contributionsDeducted - children - housing - energy - insurance - donations),
  )
  const bands = applyBands(taxableIncome, rules.incomeTaxBands)
  const incomeTax = toCents(bands.reduce((sum, band) => sum + band.tax, 0))
  const totalDeductions = toCents(socialInsurance + gesy + incomeTax)
  const net = toCents(gross - totalDeductions)

  return {
    months,
    gross,
    socialInsurance,
    socialInsuranceBase: toCents(socialInsuranceBase),
    gesy,
    gesyBase: toCents(gesyBase),
    exemptIncome,
    contributionsClaimed,
    contributionsLimit,
    contributionsDeducted: toCents(contributionsDeducted),
    childDeduction: children,
    housingDeduction: toCents(housing),
    energyDeduction: toCents(energy),
    homeInsuranceDeduction: toCents(insurance),
    donationsDeduction: toCents(donations),
    familyIncome,
    familyIncomeLimit: limit,
    withinFamilyIncomeLimit: within,
    taxableIncome,
    bands,
    incomeTax,
    totalDeductions,
    net,
  }
}

export function calculateSalary(input: SalaryInput): SalaryResult {
  const { months, ...result } = calculate(input)
  const next = calculate({ ...input, grossAnnual: atLeastZero(input.grossAnnual) + 100, monthsWorked: 12 })
  const current = months === 12 ? result : calculate({ ...input, monthsWorked: 12 })
  const topBand = [...result.bands].reverse().find((band) => band.income > 0)
  const share = (amount: number) => (result.gross > 0 ? amount / result.gross : 0)

  return {
    ...result,
    netPerMonth: months > 0 ? toCents(result.net / months) : 0,
    netPerPayment: toCents(months === 12 ? result.net / input.payments : months > 0 ? result.net / months : 0),
    effectiveTaxRate: share(result.incomeTax),
    totalDeductionRate: share(result.totalDeductions),
    marginalTaxRate: topBand?.rate ?? 0,
    keepFromNext100: toCents(next.net - current.net),
  }
}

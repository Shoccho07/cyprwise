import { COMPANY_TAX, DOMICILE, RENTAL, SDC, TAX_PARAMETERS, type TaxYear } from '../../data/taxParameters'
import { atLeastZero, toCents } from '../../utils/money'
import { incomeTaxOn } from '../salary/engine'

export type ProfitPeriod = 'from2026' | 'before2026'
export type Domicile = 'nonDom' | 'domiciled'

export interface FounderInput {
  year: TaxYear
  profit: number
  profitPeriod: ProfitPeriod
  /** Amount to pay out. null means everything that is left after corporate tax. */
  dividends: number | null
  bankInterest: number
  bondInterest: number
  rent: number
  /** Salary and other income already taxed. Uses up tax bands and the GESY cap first. */
  otherIncome: number
}

export interface FounderResult {
  corporateTaxRate: number
  corporateTax: number
  profitAfterTax: number
  dividends: number
  dividendsWereLimited: boolean
  retainedInCompany: number
  sdcOnDividends: number
  sdcOnInterest: number
  sdc: number
  gesyOnDividends: number
  gesy: number
  gesyCapReached: boolean
  taxableRent: number
  incomeTaxOnRent: number
  personalTax: number
  netDividend: number
  /** Dividends, interest and rent after personal taxes. */
  netPersonal: number
  /** Net personal income plus profit left in the company. */
  totalRetained: number
}

export function calculateFounder(input: FounderInput, domicile: Domicile): FounderResult {
  const { gesy: gesyRule } = TAX_PARAMETERS[input.year]
  const fromNewProfits = input.profitPeriod === 'from2026'
  const domiciled = domicile === 'domiciled'

  // Company level
  const profit = atLeastZero(input.profit)
  const corporateTaxRate = fromNewProfits ? COMPANY_TAX.rateFrom2026 : COMPANY_TAX.rateBefore2026
  const corporateTax = toCents(profit * corporateTaxRate)
  const profitAfterTax = toCents(profit - corporateTax)
  const requested = input.dividends === null ? profitAfterTax : atLeastZero(input.dividends)
  const dividends = toCents(Math.min(requested, profitAfterTax))
  const retainedInCompany = toCents(profitAfterTax - dividends)

  // Special Defence Contribution: only for people who are resident and domiciled
  const dividendRate = fromNewProfits ? SDC.dividendsProfitsFrom2026 : SDC.dividendsProfitsBefore2026
  const bankInterest = atLeastZero(input.bankInterest)
  const bondInterest = atLeastZero(input.bondInterest)
  const sdcOnDividends = domiciled ? toCents(dividends * dividendRate) : 0
  const sdcOnInterest = domiciled
    ? toCents(bankInterest * SDC.bankInterest + bondInterest * SDC.governmentBondInterest)
    : 0

  // GESY: one yearly cap for all income. Other income uses it first, then dividends.
  const rent = atLeastZero(input.rent)
  const otherIncome = atLeastZero(input.otherIncome)
  const room = Math.max(0, gesyRule.annualCap - otherIncome)
  const gesyDividendBase = Math.min(dividends, room)
  const passiveIncome = bankInterest + bondInterest + rent
  const gesyOtherBase = Math.min(passiveIncome, room - gesyDividendBase)
  const gesyOnDividends = toCents(gesyDividendBase * gesyRule.rate)
  const gesy = toCents(gesyOnDividends + toCents(gesyOtherBase * gesyRule.rate))

  // Rent is the only item here that is subject to income tax
  const taxableRent = toCents(rent * (1 - RENTAL.buildingDeduction))
  const incomeTaxOnRent = toCents(
    incomeTaxOn(otherIncome + taxableRent, input.year) - incomeTaxOn(otherIncome, input.year),
  )

  const sdc = toCents(sdcOnDividends + sdcOnInterest)
  const personalTax = toCents(sdc + gesy + incomeTaxOnRent)
  const netDividend = toCents(dividends - sdcOnDividends - gesyOnDividends)
  const netPersonal = toCents(dividends + passiveIncome - personalTax)

  return {
    corporateTaxRate,
    corporateTax,
    profitAfterTax,
    dividends,
    dividendsWereLimited: requested > profitAfterTax,
    retainedInCompany,
    sdcOnDividends,
    sdcOnInterest,
    sdc,
    gesyOnDividends,
    gesy,
    gesyCapReached: otherIncome + dividends + passiveIncome > gesyRule.annualCap,
    taxableRent,
    incomeTaxOnRent,
    personalTax,
    netDividend,
    netPersonal,
    totalRetained: toCents(netPersonal + retainedInCompany),
  }
}

export interface AlternativeInput {
  corporateRate: number
  dividendRate: number
  socialRate: number
}

/** Same profit and same payout share, taxed with rates the user supplies. Company chain only. */
export function calculateAlternative(profit: number, payoutShare: number, rates: AlternativeInput) {
  const base = atLeastZero(profit)
  const limit = (share: number) => Math.min(1, atLeastZero(share))
  const corporateTax = toCents(base * limit(rates.corporateRate))
  const profitAfterTax = toCents(base - corporateTax)
  const dividends = toCents(profitAfterTax * limit(payoutShare))
  const dividendTax = toCents(dividends * limit(rates.dividendRate))
  const social = toCents(dividends * limit(rates.socialRate))
  const netDividend = toCents(Math.max(0, dividends - dividendTax - social))
  const retainedInCompany = toCents(profitAfterTax - dividends)
  return {
    corporateTax,
    profitAfterTax,
    dividends,
    dividendTax,
    social,
    netDividend,
    retainedInCompany,
    totalRetained: toCents(netDividend + retainedInCompany),
  }
}

export interface DomicileAnswers {
  originCyprus: boolean | null
  /** Tax years resident in Cyprus during the 20 years before the current one. */
  yearsResident: number | null
}

export type DomicileOutcome = 'nonDom' | 'domiciled' | 'adviser' | 'incomplete'

export function assessDomicile({ originCyprus, yearsResident }: DomicileAnswers): DomicileOutcome {
  if (originCyprus === null || yearsResident === null) return 'incomplete'
  if (yearsResident >= DOMICILE.deemedDomicileAfterYears) return 'domiciled'
  return originCyprus ? 'adviser' : 'nonDom'
}

export interface ProjectionYear {
  calendarYear: number
  domicile: Domicile
  profit: number
  totalRetained: number
  cumulative: number
}

/**
 * Repeats the one-year result for ten years. Non-dom status is dropped in the first year
 * with 17 resident years among the previous 20. Rules of the chosen tax year are held constant.
 */
export function projectTenYears(
  input: FounderInput,
  startingDomicile: Domicile,
  options: { profitGrowth: number; yearsAlreadyResident: number },
): ProjectionYear[] {
  const payoutShare = calculateFounder(input, startingDomicile)
  const share = payoutShare.profitAfterTax > 0 ? payoutShare.dividends / payoutShare.profitAfterTax : 0
  const growth = Number.isFinite(options.profitGrowth) ? Math.max(-1, options.profitGrowth) : 0
  let cumulative = 0
  return Array.from({ length: 10 }, (_, index) => {
    const residentYears = atLeastZero(options.yearsAlreadyResident) + index
    const domicile: Domicile =
      startingDomicile === 'domiciled' || residentYears >= DOMICILE.deemedDomicileAfterYears ? 'domiciled' : 'nonDom'
    const profit = toCents(atLeastZero(input.profit) * (1 + growth) ** index)
    // Profits after the first year are always "from 2026" profits.
    const period: ProfitPeriod = index === 0 ? input.profitPeriod : 'from2026'
    const rate = period === 'from2026' ? COMPANY_TAX.rateFrom2026 : COMPANY_TAX.rateBefore2026
    const dividends = toCents(profit * (1 - rate) * share)
    const result = calculateFounder({ ...input, profit, profitPeriod: period, dividends }, domicile)
    cumulative = toCents(cumulative + result.totalRetained)
    return { calendarYear: input.year + index, domicile, profit, totalRetained: result.totalRetained, cumulative }
  })
}

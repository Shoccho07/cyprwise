import { COMPANY_TAX, EMPLOYER, TAX_PARAMETERS, type TaxYear } from '../../data/taxParameters'
import { atLeastZero, toCents } from '../../utils/money'
import { calculateFounder, type Domicile } from '../founder/engine'
import { calculateSalary, type SalaryResult } from '../salary/engine'
import { SALARY_DEFAULTS, toInput } from '../salary/model'

export interface MixInput {
  year: TaxYear
  /** Company profit before any pay to the owner. */
  profit: number
  domicile: Domicile
}

export interface MixResult {
  salary: number
  employerCost: number
  taxableProfit: number
  corporateTax: number
  dividend: number
  salaryResult: SalaryResult
  sdc: number
  gesyOnDividend: number
  netSalary: number
  netDividend: number
  /** Cash in the owner's hands after every tax and contribution. */
  total: number
  /** Everything paid to the state, by the company and the person. */
  totalTax: number
}

/** What the company pays on top of a yearly gross salary. */
export function employerContributions(salary: number, year: TaxYear): number {
  const pay = atLeastZero(salary)
  const rules = TAX_PARAMETERS[year]
  const capped = Math.min(pay, rules.socialInsurance.annualCeiling)
  return toCents(
    capped * (EMPLOYER.socialInsurance + EMPLOYER.redundancyFund + EMPLOYER.trainingFund) +
      pay * EMPLOYER.socialCohesion +
      Math.min(pay, rules.gesy.annualCap) * EMPLOYER.gesy,
  )
}

/** The highest salary the profit can carry, once employer contributions are paid as well. */
export function maxSalary(profit: number, year: TaxYear): number {
  let low = 0
  let high = atLeastZero(profit)
  for (let i = 0; i < 40; i += 1) {
    const middle = (low + high) / 2
    if (middle + employerContributions(middle, year) <= profit) low = middle
    else high = middle
  }
  return Math.floor(low)
}

/** One salary level. Everything left after it is taxed in the company and paid out as a dividend. */
export function calculateMix(input: MixInput, requestedSalary: number): MixResult {
  const profit = atLeastZero(input.profit)
  const salary = Math.min(atLeastZero(requestedSalary), maxSalary(profit, input.year))
  const employerCost = employerContributions(salary, input.year)
  const taxableProfit = toCents(Math.max(0, profit - salary - employerCost))
  const salaryResult = calculateSalary(toInput({ ...SALARY_DEFAULTS, year: input.year, gross: salary }))
  const company = calculateFounder(
    {
      year: input.year,
      profit: taxableProfit,
      profitPeriod: 'from2026',
      dividends: null,
      bankInterest: 0,
      bondInterest: 0,
      rent: 0,
      otherIncome: salary,
    },
    input.domicile,
  )
  const total = toCents(salaryResult.net + company.netDividend)
  return {
    salary,
    employerCost,
    taxableProfit,
    corporateTax: company.corporateTax,
    dividend: company.dividends,
    salaryResult,
    sdc: company.sdcOnDividends,
    gesyOnDividend: company.gesyOnDividends,
    netSalary: salaryResult.net,
    netDividend: company.netDividend,
    total,
    totalTax: toCents(profit - total),
  }
}

/** Evenly spaced salary levels from nothing to the maximum, for the chart. */
export function mixCurve(input: MixInput, points = 25): MixResult[] {
  const top = maxSalary(input.profit, input.year)
  return Array.from({ length: points }, (_, index) => calculateMix(input, (top * index) / (points - 1)))
}

export const MIX_CORPORATE_RATE = COMPANY_TAX.rateFrom2026

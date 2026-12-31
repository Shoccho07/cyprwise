import { EXEMPTIONS, TAX_YEARS, type TaxYear } from '../../data/taxParameters'
import { atLeastZero } from '../../utils/money'
import { mergeStored } from '../../utils/storage'
import {
  assessAll,
  isIsoDate,
  monthsWorkedInYear,
  type EligibilityAnswers,
  type EligibilityResult,
} from './eligibility'
import { calculateSalary, type ExemptionId, type Household, type SalaryInput, type SalaryResult } from './engine'

export interface SalaryForm extends EligibilityAnswers {
  year: TaxYear
  gross: number | null
  payments: 12 | 13
  newArrival: boolean
  household: Household
  children: number | null
  otherFamilyIncome: number | null
  housingCost: number | null
  energyCost: number | null
  homeInsurance: number | null
  pensionContribution: number | null
  medicalFund: number | null
  lifePremium: number | null
  lifeSumInsured: number | null
  donations: number | null
  /** Which result to show at the top. */
  view: 'best' | 'standard'
}

export const SALARY_KEY = 'salary'

export const SALARY_DEFAULTS: SalaryForm = {
  year: 2027,
  gross: 48_000,
  payments: 12,
  newArrival: false,
  startDate: null,
  yearsAway: null,
  priorWork: null,
  abroadThreeYears: null,
  formerResident: null,
  degree: null,
  monthsAbroad: null,
  household: 'single',
  children: 0,
  otherFamilyIncome: null,
  housingCost: null,
  energyCost: null,
  homeInsurance: null,
  pensionContribution: null,
  medicalFund: null,
  lifePremium: null,
  lifeSumInsured: null,
  donations: null,
  view: 'best',
}

export function restoreSalary(stored: unknown): SalaryForm {
  const form = mergeStored(SALARY_DEFAULTS, stored)
  return {
    ...form,
    year: TAX_YEARS.includes(form.year) ? form.year : SALARY_DEFAULTS.year,
    payments: form.payments === 13 ? 13 : 12,
    household: ['single', 'couple', 'singleParent'].includes(form.household) ? form.household : 'single',
  }
}

export interface SalaryScenario<Id = ExemptionId | 'none'> {
  id: Id
  result: SalaryResult
}

export interface SalaryOutcome {
  input: SalaryInput
  standard: SalaryResult
  eligibility: EligibilityResult[]
  /** Best exemption the answers support, or null. */
  best: SalaryScenario<ExemptionId> | null
  shown: SalaryScenario
  /** Result for the part of the year worked, when the job starts during the tax year. */
  firstYear: { months: number; result: SalaryResult; exemptionLost: boolean } | null
  startsLater: boolean
}

export function toInput(form: SalaryForm): SalaryInput {
  const hasChildren = form.household !== 'single'
  return {
    year: form.year,
    grossAnnual: atLeastZero(form.gross),
    payments: form.payments,
    exemption: 'none',
    household: form.household,
    children: hasChildren ? atLeastZero(form.children) : 0,
    otherFamilyIncome: atLeastZero(form.otherFamilyIncome),
    housingCost: atLeastZero(form.housingCost),
    energyCost: atLeastZero(form.energyCost),
    homeInsurance: atLeastZero(form.homeInsurance),
    pensionContribution: atLeastZero(form.pensionContribution),
    medicalFund: atLeastZero(form.medicalFund),
    lifePremium: atLeastZero(form.lifePremium),
    lifeSumInsured: atLeastZero(form.lifeSumInsured),
    donations: atLeastZero(form.donations),
  }
}

/** Everything the page shows, worked out from the answers. Returns null without a salary. */
export function evaluateSalary(form: SalaryForm): SalaryOutcome | null {
  if (!form.gross) return null
  const input = toInput(form)
  const standard = calculateSalary(input)
  const eligibility = form.newArrival ? assessAll(form, input.grossAnnual, form.year) : []
  const best = eligibility
    .filter((entry) => entry.status === 'likely')
    .map(({ id }): SalaryScenario<ExemptionId> => ({ id, result: calculateSalary({ ...input, exemption: id }) }))
    .reduce<SalaryScenario<ExemptionId> | null>((top, entry) => (!top || entry.result.net > top.result.net ? entry : top), null)
  const shown: SalaryScenario = best && form.view === 'best' ? best : { id: 'none', result: standard }

  const months = form.newArrival && isIsoDate(form.startDate) ? monthsWorkedInYear(form.startDate, form.year) : 12
  // The pay threshold is tested per tax year, so a short first year can miss it.
  const threshold =
    shown.id === 'fifty' ? EXEMPTIONS.fifty.minimumPay : shown.id === 'twentyFive' ? EXEMPTIONS.twentyFive.minimumPay : 0
  const exemptionLost = (input.grossAnnual * months) / 12 <= threshold
  return {
    input: { ...input, exemption: shown.id },
    standard,
    eligibility,
    best,
    shown,
    firstYear:
      months > 0 && months < 12
        ? {
            months,
            exemptionLost,
            result: calculateSalary({ ...input, exemption: exemptionLost ? 'none' : shown.id, monthsWorked: months }),
          }
        : null,
    startsLater: months === 0,
  }
}

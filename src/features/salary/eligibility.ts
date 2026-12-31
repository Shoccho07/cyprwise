import { EXEMPTIONS, type TaxYear } from '../../data/taxParameters'
import type { ExemptionId } from './engine'

export type YesNo = 'yes' | 'no'
export type YearsAway = 'under7' | '7to9' | '10to14' | '15plus'
export type PriorWork = 'never' | 'over15' | 'within15'
export type MonthsAbroad = 'under36' | '36to83' | '84'

export interface EligibilityAnswers {
  /** First day of the job in Cyprus, as YYYY-MM-DD. */
  startDate: string | null
  /** Consecutive tax years without Cyprus tax residency, just before starting. */
  yearsAway: YearsAway | null
  /** Earlier employment in Cyprus, ignoring occasional work of up to 120 days in a year. */
  priorWork: PriorWork | null
  /** Employed abroad by a non-Cypriot employer for the three years just before starting. */
  abroadThreeYears: YesNo | null
  /** Was once a Cyprus tax resident. */
  formerResident: YesNo | null
  degree: YesNo | null
  /** Full-time work abroad in the 84 months before starting. */
  monthsAbroad: MonthsAbroad | null
}

export interface Criterion {
  text: string
  /** null means the question has not been answered yet. */
  met: boolean | null
}

export type EligibilityStatus = 'likely' | 'check' | 'incomplete' | 'no'

export interface EligibilityResult {
  id: ExemptionId
  status: EligibilityStatus
  criteria: Criterion[]
  note?: string
}

export const EXEMPTION_NAMES: Record<ExemptionId, string> = {
  fifty: '50% first-employment exemption',
  twentyFive: '25% returning-resident exemption',
  twenty: '20% first-employment exemption',
}

const eur = (n: number) => `€${n.toLocaleString('en-GB')}`

function resolve(criteria: Criterion[]): EligibilityStatus {
  if (criteria.some((c) => c.met === false)) return 'no'
  if (criteria.some((c) => c.met === null)) return 'incomplete'
  return 'likely'
}

const known = <T>(value: T | null, test: (value: T) => boolean): boolean | null =>
  value === null ? null : test(value)

export function isIsoDate(value: string | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const time = Date.parse(`${value}T00:00:00Z`)
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value
}

export function assessFifty(answers: EligibilityAnswers, pay: number, year: TaxYear): EligibilityResult {
  const rule = EXEMPTIONS.fifty
  const start = isIsoDate(answers.startDate) ? answers.startDate : null
  const startYear = start ? Number(start.slice(0, 4)) : null
  const criteria: Criterion[] = [
    { text: `Pay above ${eur(rule.minimumPay)} a year`, met: pay > rule.minimumPay },
    { text: 'Job in Cyprus started in 2022 or later', met: known(start, (d) => d >= rule.earliestStart) },
    {
      text: `${year} is within the first ${rule.durationYears} tax years`,
      met: known(startYear, (s) => year >= s && year < s + rule.durationYears),
    },
    {
      text: `Not a Cyprus tax resident for the ${rule.nonResidentYears} years before starting`,
      met: known(answers.yearsAway, (y) => y === '15plus'),
    },
    {
      text: `No job in Cyprus during those ${rule.nonResidentYears} years`,
      met: known(answers.priorWork, (w) => w !== 'within15'),
    },
  ]
  const status = resolve(criteria)
  const onlyFails = (index: number) => criteria.every((c, i) => (i === index ? c.met === false : c.met === true))

  // Transitional protection we can recognise but not confirm.
  if (start && start < rule.earliestStart && pay > rule.minimumPay && answers.yearsAway !== null) {
    if (answers.yearsAway === '10to14' || answers.yearsAway === '15plus') {
      return {
        id: 'fifty',
        status: 'check',
        criteria,
        note: 'You started before 2022. Transitional rules may still give you this exemption. Ask a tax adviser to confirm.',
      }
    }
  }
  if (start && start < rule.transitionalStartBefore && answers.yearsAway === '10to14' && onlyFails(3)) {
    return {
      id: 'fifty',
      status: 'check',
      criteria,
      note: 'You started before 30 June 2023, when ten years away was enough. You may keep the exemption for that first job. Ask a tax adviser to confirm.',
    }
  }
  return { id: 'fifty', status, criteria }
}

export function assessTwenty(answers: EligibilityAnswers, year: TaxYear, fiftyStatus: EligibilityStatus): EligibilityResult {
  const rule = EXEMPTIONS.twenty
  const start = isIsoDate(answers.startDate) ? answers.startDate : null
  const startYear = start ? Number(start.slice(0, 4)) : null
  const criteria: Criterion[] = [
    {
      text: 'Job in Cyprus started after 26 July 2022 and by the end of 2027',
      met: known(start, (d) => d > rule.startAfter && d <= rule.startUntil),
    },
    {
      text: `${year} is one of the ${rule.durationYears} tax years after the year you started`,
      met: known(startYear, (s) => year > s && year <= s + rule.durationYears),
    },
    { text: 'First job in Cyprus', met: known(answers.priorWork, (w) => w === 'never') },
    {
      text: `Employed abroad by a non-Cypriot employer for the ${rule.yearsEmployedAbroad} years before starting`,
      met: known(answers.abroadThreeYears, (a) => a === 'yes'),
    },
    { text: 'Not using the 50% exemption', met: fiftyStatus !== 'likely' },
  ]
  const startsNextYear = startYear === year
  return {
    id: 'twenty',
    status: resolve(criteria),
    criteria,
    ...(startsNextYear
      ? { note: `This exemption begins in the year after you start, so it could apply from ${year + 1}.` }
      : {}),
  }
}

export function assessTwentyFive(answers: EligibilityAnswers, pay: number, year: TaxYear): EligibilityResult {
  const rule = EXEMPTIONS.twentyFive
  const start = isIsoDate(answers.startDate) ? answers.startDate : null
  const startYear = start ? Number(start.slice(0, 4)) : null
  const workedLongEnough =
    answers.monthsAbroad === null
      ? null
      : answers.monthsAbroad === '84'
        ? true
        : answers.monthsAbroad === 'under36'
          ? false
          : known(answers.degree, (d) => d === 'yes')
  const criteria: Criterion[] = [
    { text: `Pay above ${eur(rule.minimumPay)} a year`, met: pay > rule.minimumPay },
    { text: 'Work in Cyprus started after 1 January 2025', met: known(start, (d) => d > rule.startAfter) },
    {
      text: `${year} is within the first ${rule.durationYears} years`,
      met: known(startYear, (s) => year >= s && year < s + rule.durationYears),
    },
    {
      text: 'Was a Cyprus tax resident at some point in the past',
      met: known(answers.formerResident, (f) => f === 'yes'),
    },
    {
      text: `Not a Cyprus tax resident for the ${rule.nonResidentYears} years before starting`,
      met: known(answers.yearsAway, (y) => y !== 'under7'),
    },
    {
      text: `Worked full time abroad for ${rule.monthsAbroadWithDegree} of the last 84 months with a degree, or all 84 without`,
      met: workedLongEnough,
    },
  ]
  return { id: 'twentyFive', status: resolve(criteria), criteria }
}

export function assessAll(answers: EligibilityAnswers, pay: number, year: TaxYear): EligibilityResult[] {
  const fifty = assessFifty(answers, pay, year)
  return [fifty, assessTwentyFive(answers, pay, year), assessTwenty(answers, year, fifty.status)]
}

/** Months worked in the tax year, counting the starting month in proportion to its days. */
export function monthsWorkedInYear(startDate: string | null, year: number): number {
  if (!isIsoDate(startDate)) return 12
  const [startYear = 0, month = 1, day = 1] = startDate.split('-').map(Number)
  if (startYear < year) return 12
  if (startYear > year) return 0
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return 12 - month + (daysInMonth - day + 1) / daysInMonth
}

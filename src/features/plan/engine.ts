import { tasksFor, type Nationality } from '../../data/checklist'
import { CITIES, CITY_NAMES, type City, type HouseholdSize } from '../../data/costOfLiving'
import { deadlinesFor, type Deadline } from '../../data/deadlines'
import { DOMICILE, EXEMPTIONS, FAMILY_DEDUCTIONS, TAX_YEARS, type TaxYear } from '../../data/taxParameters'
import { atLeastZero, formatEuro } from '../../utils/money'
import { assessDomicile, calculateFounder, type FounderInput } from '../founder/engine'
import { calculateMix } from '../mix/engine'
import { benchmarkCosts, calculateBudget, type Budget } from '../relocation/engine'
import { assessAll, EXEMPTION_NAMES, isIsoDate, type PriorWork, type YearsAway, type YesNo } from '../salary/eligibility'
import { calculateSalary, familyIncomeLimit } from '../salary/engine'
import { SALARY_DEFAULTS, toInput, type SalaryForm } from '../salary/model'

export interface PlanForm {
  work: 'employee' | 'founder'
  nationality: Nationality
  moveDate: string | null
  city: City
  household: HouseholdSize
  children: number | null
  /** Employees */
  pay: number | null
  yearsAway: YearsAway | null
  priorWork: PriorWork | null
  abroadThreeYears: YesNo | null
  formerResident: YesNo | null
  /** Founders */
  profit: number | null
  origin: 'abroad' | 'cyprus' | null
  yearsResident: number | null
}

export interface Opportunity {
  id: string
  title: string
  /** Estimated value a year in euro, or null when it cannot be put in numbers. */
  value: number | null
  text: string
}

export interface Plan {
  year: TaxYear
  scenarios: { name: string; year: number; month: number }[]
  opportunities: Opportunity[]
  deadlines: Deadline[]
  documents: { purpose: string; items: string[] }[]
  budget: Budget & { city: string }
  /** What is left a month in every city, best first. */
  cities: { city: string; left: number }[]
  questions: string[]
  cautions: string[]
}

export const PLAN_DEFAULTS: PlanForm = {
  work: 'founder',
  nationality: 'eu',
  moveDate: null,
  city: 'limassol',
  household: 'single',
  children: 0,
  pay: 60_000,
  yearsAway: null,
  priorWork: null,
  abroadThreeYears: null,
  formerResident: null,
  profit: 100_000,
  origin: 'abroad',
  yearsResident: 0,
}

/** What is still needed before a plan makes sense. */
export function missingAnswers(form: PlanForm): string[] {
  const missing: string[] = []
  if (!isIsoDate(form.moveDate)) missing.push('The day you move')
  if (form.work === 'employee') {
    if (!form.pay) missing.push('Your gross pay')
    if (!form.yearsAway || !form.priorWork || !form.abroadThreeYears || !form.formerResident) missing.push('Your answers about past work and residence')
  } else {
    if (!form.profit) missing.push('Your company profit')
    if (form.origin === null || form.yearsResident === null) missing.push('Your domicile')
  }
  return missing
}

const taxYear = (moveDate: string): TaxYear => TAX_YEARS.find((year) => year === Number(moveDate.slice(0, 4))) ?? 2027
const byValue = (a: Opportunity, b: Opportunity) => (b.value ?? 0) - (a.value ?? 0)

export function buildPlan(form: PlanForm): Plan | null {
  if (missingAnswers(form).length > 0 || !isIsoDate(form.moveDate)) return null
  const year = taxYear(form.moveDate)
  const children = form.household === 'family' ? Math.floor(atLeastZero(form.children)) : 0
  const own = form.work === 'employee' ? employeePart(form, year, children) : founderPart(form, year)
  const best = Math.max(...own.scenarios.map((scenario) => scenario.month))
  const costs = benchmarkCosts(form.city, { home: 'apartment', household: form.household, schoolChildren: 0 })

  return {
    year,
    scenarios: own.scenarios,
    opportunities: [...own.opportunities].sort(byValue),
    deadlines: deadlinesFor({ moveDate: form.moveDate, nationality: form.nationality, work: form.work }),
    documents: documentsFor(form, children),
    budget: { ...calculateBudget(best, costs), city: CITY_NAMES[form.city] },
    cities: CITIES.map((city) => ({
      city: CITY_NAMES[city],
      left: calculateBudget(best, benchmarkCosts(city, { home: 'apartment', household: form.household, schoolChildren: 0 })).surplus,
    })).sort((a, b) => b.left - a.left),
    questions: [...own.questions, ...sharedQuestions(form)],
    cautions: [
      ...own.cautions,
      'Your old country decides when you stop being tax resident there. This plan covers Cyprus only.',
      ...(TAX_YEARS.some((known) => known === Number(form.moveDate?.slice(0, 4))) ? [] : [`We used ${year} tax rules, because the rules for your year are not available.`]),
      ...(form.moveDate.slice(5) > '01-01' ? ['Amounts are for a full year. In your first year you work, or are resident, for part of it.'] : []),
    ],
  }
}

function employeePart(form: PlanForm, year: TaxYear, children: number) {
  const gross = atLeastZero(form.pay)
  const household = form.household === 'single' ? 'single' : 'couple'
  const base: SalaryForm = { ...SALARY_DEFAULTS, year, gross, household, children }
  const run = (change: Partial<SalaryForm> = {}, exemption: 'none' | 'fifty' | 'twentyFive' | 'twenty' = 'none') =>
    calculateSalary({ ...toInput({ ...base, ...change }), exemption })
  const standard = run()
  const answers = {
    startDate: form.moveDate,
    yearsAway: form.yearsAway,
    priorWork: form.priorWork,
    abroadThreeYears: form.abroadThreeYears,
    formerResident: form.formerResident,
    degree: null,
    monthsAbroad: null,
  }
  const results = assessAll(answers, gross, year)
  const likely = results.filter((entry) => entry.status === 'likely').map((entry) => ({ id: entry.id, result: run({}, entry.id) }))
  const best = [...likely].sort((a, b) => b.result.net - a.result.net)[0]

  const opportunities: Opportunity[] = []
  if (best) {
    opportunities.push({
      id: 'exemption',
      title: `Claim the ${EXEMPTION_NAMES[best.id]}`,
      value: best.result.net - standard.net,
      text: `It can last up to ${EXEMPTIONS[best.id].durationYears} tax years. Give payroll form T.F.59 and keep proof of where you lived and worked before.${best.id === 'twenty' ? ' It starts in the tax year after you begin.' : ''}`,
    })
  }
  const limit = EXEMPTIONS.fifty.minimumPay
  const aboveLimit = assessAll(answers, limit + 1, year).find((entry) => entry.id === 'fifty')
  if (gross <= limit && gross >= limit * 0.8 && aboveLimit?.status === 'likely') {
    const target = run({ gross: limit + 1 }, 'fifty')
    opportunities.push({
      id: 'threshold',
      title: `Ask for a salary above ${formatEuro(limit)}`,
      value: target.net - (best?.result.net ?? standard.net),
      text: `You are ${formatEuro(limit + 1 - gross)} short of the 50% exemption. Passing the threshold matters far more than the raise itself.`,
    })
  }
  const housing = run({ housingCost: FAMILY_DEDUCTIONS.housingMax }).net - standard.net
  if (housing > 0) {
    opportunities.push({
      id: 'housing',
      title: 'Deduct your rent or mortgage interest',
      value: housing,
      text: `Up to ${formatEuro(FAMILY_DEDUCTIONS.housingMax)} for your main home. Pay rent electronically and keep the confirmations.`,
    })
  }
  if (children > 0) {
    const without = run({ children: 0 }).net
    if (standard.net > without) {
      opportunities.push({
        id: 'children',
        title: 'Claim the deduction for your children',
        value: standard.net - without,
        text: 'Each parent claims separately, and both must agree to share tax information. This amount is already in your figures.',
      })
    }
  }
  const income = familyIncomeLimit(household, children)
  return {
    scenarios: [
      { name: 'Standard taxation', year: standard.net, month: standard.netPerMonth },
      ...likely.map(({ id, result }) => ({ name: `With the ${EXEMPTION_NAMES[id]}`, year: result.net, month: result.netPerMonth })),
    ],
    opportunities,
    questions: [
      ...(best ? [`Which documents will the Tax Department accept as proof for the ${EXEMPTION_NAMES[best.id]}?`] : []),
      ...(results.some((entry) => entry.status === 'check' || entry.status === 'incomplete')
        ? ['Do any of the new-arrival exemptions apply to me, given my past residence and work?']
        : []),
      ...(best?.id === 'fifty' ? ['I start during the year. How is the €55,000 threshold tested for that first part year?'] : []),
      'Can my employer apply the exemption and my deductions through payroll from the first month?',
    ],
    cautions: [
      ...(gross > income ? [`Family income is above ${formatEuro(income)}, so the child, housing and energy deductions do not apply.`] : []),
      ...(household === 'couple' ? ['We assumed your partner has no income. A second income can end the family deductions.'] : []),
    ],
  }
}

function founderPart(form: PlanForm, year: TaxYear) {
  const profit = atLeastZero(form.profit)
  const input: FounderInput = { year, profit, profitPeriod: 'from2026', dividends: null, bankInterest: 0, bondInterest: 0, rent: 0, otherIncome: 0 }
  const outcome = assessDomicile({ originCyprus: form.origin === 'cyprus', yearsResident: form.yearsResident })
  const nonDom = calculateFounder(input, 'nonDom')
  const domiciled = calculateFounder(input, 'domiciled')
  const mine = outcome === 'nonDom' ? 'nonDom' : 'domiciled'
  const all = mine === 'nonDom' ? nonDom : domiciled
  const mix = calculateMix({ year, profit, domicile: mine }, 24_000)
  const month = (value: number) => ({ year: value, month: value / 12 })
  const gap = nonDom.netDividend - domiciled.netDividend
  const cost = all.netDividend - mix.total

  const opportunities: Opportunity[] = []
  if (mine === 'nonDom') {
    opportunities.push({
      id: 'non-dom',
      title: 'Declare your non-dom status before the first dividend',
      value: gap,
      text: `Without the declaration, the company may withhold the Special Defence Contribution. Over ten years at this profit it adds up to about ${formatEuro(gap * 10)}. The status can last until you have been resident for ${DOMICILE.deemedDomicileAfterYears} of the previous ${DOMICILE.windowYears} tax years.`,
    })
  } else {
    opportunities.push({
      id: 'domicile',
      title: 'Have your domicile checked',
      value: gap,
      text: 'We used the domiciled result. If you turn out to be non-domiciled, this is what it would be worth each year.',
    })
  }
  if (cost > 0) {
    opportunities.push({
      id: 'mix',
      title: 'Choose your salary level on purpose',
      value: cost,
      text: `This is the yearly cash cost of a ${formatEuro(mix.salary)} salary compared with dividends alone. It pays for insured earnings, so decide with an adviser how much cover you need.`,
    })
  }
  opportunities.push({
    id: 'retain',
    title: 'Leave profit in the company when you do not need it',
    value: null,
    text: 'Deemed dividends no longer exist for profits from 2026. Money you leave in the company pays corporate tax only, until you take it out.',
  })
  return {
    scenarios: [
      { name: 'Dividends only', ...month(all.netDividend) },
      { name: `${formatEuro(mix.salary)} salary, the rest as dividend`, ...month(mix.total) },
      { name: mine === 'nonDom' ? 'If you were domiciled, dividends only' : 'If you were non-dom, dividends only', ...month(mine === 'nonDom' ? domiciled.netDividend : nonDom.netDividend) },
    ],
    opportunities,
    questions: [
      'What level of insured earnings do I need if I work in my own company?',
      'What does the Tax Department expect as proof that the company is run from Cyprus?',
      ...(mine === 'nonDom' ? ['When should I file my non-dom declaration, and what supports it?'] : ['Could I still qualify as non-domiciled, and what would I have to show?']),
      'What will accounting, audit and yearly filings cost for a company of this size?',
      'Does moving me or my company trigger an exit tax in my current country?',
    ],
    cautions: ['Accounting, audit, VAT and the cost of running the company are not included.'],
  }
}

function sharedQuestions(form: PlanForm): string[] {
  return [
    'Will I be a Cyprus tax resident in my first year under the 183-day or the 60-day rule?',
    ...(form.nationality === 'nonEu' ? ['Which residence and work permit fits my situation, and may I work while I wait?'] : []),
  ]
}

function documentsFor(form: PlanForm, children: number): Plan['documents'] {
  const tasks = new Set(tasksFor({ nationality: form.nationality, work: form.work, children: children > 0 }).map((task) => task.id))
  const all: [string, string, string[]][] = [
    ['eu-meu1', 'Registration certificate (MEU1)', ['passport or national ID', 'proof of work or income', 'proof of address']],
    ['non-eu-register', 'Registration and biometrics', ['entry permit', 'passport', 'contract', 'health cover', 'proof of address']],
    ['exemption-evidence', 'New-arrival exemption', ['foreign tax residency certificates', 'old contracts and payslips', 'university degree, if you have one']],
    ['bank-account', 'Personal bank account', ['passport or national ID', 'proof of address', 'Tax Identification Code', 'evidence of income']],
    ['bank-company', 'Company bank account', ['shareholder details', 'contracts with clients', 'proof of the source of funds', 'an explanation of where the business is run']],
    ['family-documents', 'Family', ['marriage and birth certificates', 'an apostille and official translation where needed']],
  ]
  return all
    .filter(([id]) => tasks.has(id) && !(id === 'exemption-evidence' && form.work === 'founder') && !(id === 'family-documents' && form.household === 'single'))
    .map(([, purpose, items]) => ({ purpose, items }))
}

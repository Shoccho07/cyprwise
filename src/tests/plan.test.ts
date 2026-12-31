import { describe, expect, it } from 'vitest'
import { addMonths, deadlinesFor, toCalendar } from '../data/deadlines'
import { EXAMPLES } from '../data/examples'
import { buildPlan, missingAnswers, PLAN_DEFAULTS, type PlanForm } from '../features/plan/engine'

const founder: PlanForm = { ...PLAN_DEFAULTS, moveDate: '2027-03-01' }
const employee: PlanForm = {
  ...PLAN_DEFAULTS,
  work: 'employee',
  moveDate: '2027-01-01',
  pay: 60_000,
  yearsAway: '15plus',
  priorWork: 'never',
  abroadThreeYears: 'yes',
  formerResident: 'no',
}

describe('dates', () => {
  it('adds months and respects short months', () => {
    expect(addMonths('2027-03-01', 4)).toBe('2027-07-01')
    expect(addMonths('2026-10-31', 4)).toBe('2027-02-28')
    expect(addMonths('2027-10-31', 4)).toBe('2028-02-29')
  })
  it('lists the dates for an EU founder in order', () => {
    const list = deadlinesFor({ moveDate: '2027-03-01', nationality: 'eu', work: 'founder' })
    expect(list.map((entry) => `${entry.id} ${entry.date}`)).toEqual([
      'meu1 2027-07-01',
      'days 2027-10-01',
      'tf59 2028-01-15',
      'return 2028-07-31',
      'company-return 2029-01-31',
    ])
  })
  it('leaves out the EU certificate for other citizens', () => {
    expect(deadlinesFor({ moveDate: '2027-03-01', nationality: 'nonEu', work: 'other' }).map((entry) => entry.id)).toEqual(['days', 'return'])
  })
  it('writes a valid calendar', () => {
    const text = toCalendar(deadlinesFor({ moveDate: '2027-03-01', nationality: 'eu', work: 'founder' }), new Date('2026-12-31T10:00:00Z'))
    expect(text).toContain('DTSTAMP:20261231T100000Z')
    expect(text).toContain('DTSTART;VALUE=DATE:20270701')
    expect(text.match(/BEGIN:VEVENT/g)).toHaveLength(5)
    for (const line of text.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
  })
})

describe('relocation plan', () => {
  it('says what is missing', () => {
    expect(buildPlan(PLAN_DEFAULTS)).toBeNull()
    expect(missingAnswers({ ...employee, pay: null, yearsAway: null })).toHaveLength(2)
  })
  it('ranks the 50% exemption first for a new employee', () => {
    const plan = buildPlan(employee)
    // Same amounts as the salary calculator: €52,730 with the exemption and €45,291 without.
    expect(plan?.scenarios.map((scenario) => Math.round(scenario.year))).toContain(52_730)
    expect(plan?.opportunities[0]?.id).toBe('exemption')
    expect(Math.round(plan?.opportunities[0]?.value ?? 0)).toBe(7_439)
  })
  it('points out the threshold only to people who are close and would qualify', () => {
    const close = buildPlan({ ...employee, pay: 52_000 })
    expect(close?.opportunities[0]?.id).toBe('threshold')
    expect(buildPlan({ ...employee, pay: 30_000 })?.opportunities.some((item) => item.id === 'threshold')).toBe(false)
    expect(buildPlan({ ...employee, pay: 52_000, yearsAway: 'under7' })?.opportunities.some((item) => item.id === 'threshold')).toBe(false)
  })
  it('shows a founder the value of non-dom status and the price of a salary', () => {
    const plan = buildPlan(founder)
    expect(plan?.scenarios[0]?.year).toBe(82_747.5)
    expect(plan?.opportunities.find((item) => item.id === 'non-dom')?.value).toBe(4_250)
    expect(plan?.questions.length).toBeGreaterThan(4)
  })
  it('uses the cautious result when domicile is unclear', () => {
    expect(buildPlan({ ...founder, origin: 'cyprus' })?.scenarios[0]?.year).toBe(78_497.5)
  })
  it('says so when the year has no rules yet', () => {
    expect(buildPlan({ ...founder, moveDate: '2029-03-01' })?.cautions.join(' ')).toContain('We used 2027 tax rules')
  })
})

describe('worked examples', () => {
  it('have unique addresses and titles', () => {
    expect(new Set(EXAMPLES.map((entry) => entry.slug)).size).toBe(EXAMPLES.length)
    expect(new Set(EXAMPLES.map((entry) => entry.title)).size).toBe(EXAMPLES.length)
  })
})

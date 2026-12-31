import { describe, expect, it } from 'vitest'
import { evaluateSalary, restoreSalary, SALARY_DEFAULTS, type SalaryForm } from '../features/salary/model'

const arrival: SalaryForm = {
  ...SALARY_DEFAULTS,
  gross: 72_000,
  newArrival: true,
  startDate: '2027-04-01',
  yearsAway: '15plus',
  priorWork: 'never',
  abroadThreeYears: 'yes',
  formerResident: 'no',
}

describe('salary page results', () => {
  it('needs a salary', () => expect(evaluateSalary({ ...SALARY_DEFAULTS, gross: null })).toBeNull())
  it('picks the exemption the answers support', () => {
    expect(evaluateSalary(arrival)?.best?.id).toBe('fifty')
    expect(evaluateSalary({ ...arrival, view: 'standard' })?.shown.id).toBe('none')
    expect(evaluateSalary({ ...arrival, newArrival: false })?.best).toBeNull()
  })
  it('tests the pay threshold on a part year', () => {
    expect(evaluateSalary(arrival)?.firstYear).toMatchObject({ months: 9, exemptionLost: true, result: { gross: 54_000, exemptIncome: 0 } })
    expect(evaluateSalary({ ...arrival, gross: 80_000 })?.firstYear).toMatchObject({ exemptionLost: false, result: { exemptIncome: 30_000 } })
  })
  it('notices a job that starts after the tax year', () => {
    expect(evaluateSalary({ ...arrival, year: 2026 })).toMatchObject({ startsLater: true, best: null })
  })
  it('repairs damaged saved answers', () => {
    expect(restoreSalary({ year: 1999, payments: 7, household: 'x', gross: 50_000 })).toMatchObject({
      year: 2027,
      payments: 12,
      household: 'single',
      gross: 50_000,
    })
  })
})

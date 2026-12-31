import { describe, expect, it } from 'vitest'
import { calculateMix, employerContributions, maxSalary, mixCurve, type MixInput } from '../features/mix/engine'

const base: MixInput = { year: 2027, profit: 150_000, domicile: 'nonDom' }

describe('employer contributions worked by hand', () => {
  it('adds 15.4% below the ceiling', () => expect(employerContributions(40_000, 2027)).toBe(6_160))
  it('caps the first three funds at €73,008 in 2027 and never caps social cohesion', () => {
    // 73,008 × 10.5% = 7,665.84; 100,000 × 2% = 2,000; 100,000 × 2.9% = 2,900
    expect(employerContributions(100_000, 2027)).toBe(12_565.84)
    // 7,665.84 + 200,000 × 2% + 180,000 × 2.9%
    expect(employerContributions(200_000, 2027)).toBe(16_885.84)
  })
})

describe('salary and dividend together', () => {
  it('matches the founder simulator without a salary', () => {
    const r = calculateMix({ ...base, profit: 100_000 }, 0)
    expect(r.total).toBe(82_747.5)
    expect(r.employerCost).toBe(0)
  })
  it('works through a €24,000 salary by hand', () => {
    const r = calculateMix(base, 24_000)
    // employer 3,696; taxable 122,304; tax 18,345.60; dividend 103,958.40; GESY 2,754.90
    expect([r.employerCost, r.taxableProfit, r.corporateTax, r.dividend]).toEqual([3_696, 122_304, 18_345.6, 103_958.4])
    expect(r.gesyOnDividend).toBe(2_754.9)
    // salary: 2,112 Social Insurance and 636 GESY, taxable 21,252, no income tax
    expect(r.netSalary).toBe(21_252)
    expect(r.total).toBe(122_455.5)
  })
  it('accounts for every euro', () => {
    for (const r of mixCurve({ ...base, domicile: 'domiciled' })) {
      const paid =
        r.employerCost + r.corporateTax + r.sdc + r.gesyOnDividend +
        r.salaryResult.socialInsurance + r.salaryResult.gesy + r.salaryResult.incomeTax
      expect(r.total + paid).toBeCloseTo(150_000, 1)
      expect(r.totalTax).toBeCloseTo(paid, 1)
    }
  })
  it('never pays a salary the company cannot afford', () => {
    const top = maxSalary(50_000, 2027)
    expect(top + employerContributions(top, 2027)).toBeLessThanOrEqual(50_000)
    expect(top + 1 + employerContributions(top + 1, 2027)).toBeGreaterThan(50_000)
    expect(calculateMix({ ...base, profit: 50_000 }, 999_999).salary).toBe(top)
  })
  it('gives zero without a profit', () => expect(calculateMix({ ...base, profit: 0 }, 10_000).total).toBe(0))
})

import { describe, expect, it } from 'vitest'
import {
  calculateSalary,
  childDeduction,
  exemptAmount,
  familyIncomeLimit,
  incomeTaxOn,
  type SalaryInput,
} from '../features/salary/engine'

const base: SalaryInput = {
  year: 2026,
  grossAnnual: 60_000,
  payments: 12,
  exemption: 'none',
  household: 'single',
  children: 0,
  otherFamilyIncome: 0,
  housingCost: 0,
  energyCost: 0,
  homeInsurance: 0,
  pensionContribution: 0,
  medicalFund: 0,
  lifePremium: 0,
  lifeSumInsured: 0,
  donations: 0,
}
const run = (changes: Partial<SalaryInput> = {}) => calculateSalary({ ...base, ...changes })

/**
 * Independent reference, written a different way on purpose: a closed formula per band
 * with constants typed out by hand, not read from the application's data files.
 */
function referenceTax(t: number): number {
  if (t <= 22_000) return 0
  if (t <= 32_000) return t * 0.2 - 4_400
  if (t <= 42_000) return t * 0.25 - 6_000
  if (t <= 72_000) return t * 0.3 - 8_100
  return t * 0.35 - 11_700
}
function referenceNet(gross: number, ceiling: number): number {
  const contributions = Math.min(gross, ceiling) * 0.088 + Math.min(gross, 180_000) * 0.0265
  return gross - contributions - referenceTax(gross - Math.min(contributions, gross / 5))
}

describe('income tax bands', () => {
  it.each([
    [0, 0],
    [22_000, 0],
    [22_001, 0.2],
    [32_000, 2_000],
    [32_001, 2_000.25],
    [42_000, 4_500],
    [42_001, 4_500.3],
    [72_000, 13_500],
    [72_001, 13_500.35],
    [100_000, 23_300],
  ])('taxable income of %d gives %d', (income, tax) => {
    expect(incomeTaxOn(income, 2026)).toBeCloseTo(tax, 2)
    expect(incomeTaxOn(income, 2027)).toBeCloseTo(tax, 2)
  })
  it('treats negative and invalid income as zero', () => {
    expect(incomeTaxOn(-5_000, 2026)).toBe(0)
    expect(incomeTaxOn(Number.NaN, 2026)).toBe(0)
  })
})

describe('salary worked by hand', () => {
  it('€60,000 in 2026 without an exemption', () => {
    const r = run()
    expect(r.socialInsurance).toBe(5_280)
    expect(r.gesy).toBe(1_590)
    expect(r.taxableIncome).toBe(53_130)
    expect(r.incomeTax).toBe(7_839)
    expect(r.net).toBe(45_291)
    expect(r.netPerMonth).toBe(3_774.25)
    expect(r.marginalTaxRate).toBe(0.3)
  })
  it('€60,000 with the 50% exemption, where the one-fifth limit applies', () => {
    const r = run({ exemption: 'fifty' })
    expect(r.exemptIncome).toBe(30_000)
    expect(r.contributionsClaimed).toBe(6_870)
    expect(r.contributionsDeducted).toBe(6_000)
    expect(r.taxableIncome).toBe(24_000)
    expect(r.incomeTax).toBe(400)
    expect(r.net).toBe(52_730)
  })
  it('€100,000 in 2026, above the Social Insurance ceiling', () => {
    const r = run({ grossAnnual: 100_000 })
    expect(r.socialInsurance).toBe(6_063.55)
    expect(r.gesy).toBe(2_650)
    expect(r.incomeTax).toBe(20_250.26)
    expect(r.net).toBe(71_036.19)
  })
  it('€200,000 in 2027, above both ceilings', () => {
    const r = run({ grossAnnual: 200_000, year: 2027 })
    expect(r.socialInsurance).toBe(6_424.7)
    expect(r.gesy).toBe(4_770)
    expect(r.net).toBeCloseTo(134_423.44, 1)
  })
})

describe('independent reference sweep', () => {
  it('agrees within two cents for salaries from €0 to €400,000', () => {
    for (let gross = 0; gross <= 400_000; gross += 1_237) {
      expect(Math.abs(run({ grossAnnual: gross }).net - referenceNet(gross, 68_904))).toBeLessThan(0.02)
      expect(Math.abs(run({ grossAnnual: gross, year: 2027 }).net - referenceNet(gross, 73_008))).toBeLessThan(0.02)
    }
  })
  it('always adds up to gross pay', () => {
    for (let gross = 0; gross <= 1_000_000; gross += 7_919) {
      const r = run({ grossAnnual: gross, exemption: 'fifty' })
      expect(r.net + r.incomeTax + r.socialInsurance + r.gesy).toBeCloseTo(r.gross, 1)
    }
  })
})

describe('contribution ceilings', () => {
  it('stops Social Insurance at the ceiling of each year', () => {
    expect(run({ grossAnnual: 68_904 }).socialInsurance).toBe(run({ grossAnnual: 68_905 }).socialInsurance)
    expect(run({ grossAnnual: 73_008, year: 2027 }).socialInsurance).toBe(6_424.7)
    expect(run({ grossAnnual: 90_000, year: 2027 }).socialInsurance).toBe(6_424.7)
  })
  it('stops GESY at €180,000', () => {
    expect(run({ grossAnnual: 180_000 }).gesy).toBe(4_770)
    expect(run({ grossAnnual: 500_000 }).gesy).toBe(4_770)
  })
})

describe('exemption amounts', () => {
  it('caps the 20% exemption at €8,550', () => {
    expect(exemptAmount('twenty', 40_000)).toBe(8_000)
    expect(exemptAmount('twenty', 42_750)).toBe(8_550)
    expect(exemptAmount('twenty', 54_000)).toBe(8_550)
  })
  it('caps the 25% exemption at €25,000', () => {
    expect(exemptAmount('twentyFive', 80_000)).toBe(20_000)
    expect(exemptAmount('twentyFive', 150_000)).toBe(25_000)
  })
  it('does not cap the 50% exemption', () => expect(exemptAmount('fifty', 300_000)).toBe(150_000))
  it('never reduces Social Insurance or GESY', () => {
    expect(run({ exemption: 'fifty' }).socialInsurance).toBe(run().socialInsurance)
    expect(run({ exemption: 'fifty' }).gesy).toBe(run().gesy)
  })
})

describe('family deductions', () => {
  it('adds up per child and doubles for a single parent', () => {
    expect([0, 1, 2, 3, 4].map((n) => childDeduction('couple', n))).toEqual([0, 1_000, 2_250, 3_750, 5_250])
    expect(childDeduction('singleParent', 2)).toBe(4_500)
    expect(childDeduction('single', 2)).toBe(0)
  })
  it('uses the right income limit', () => {
    expect(familyIncomeLimit('single', 0)).toBe(40_000)
    expect(familyIncomeLimit('couple', 0)).toBe(100_000)
    expect(familyIncomeLimit('couple', 2)).toBe(100_000)
    expect(familyIncomeLimit('couple', 3)).toBe(150_000)
    expect(familyIncomeLimit('singleParent', 4)).toBe(150_000)
    expect(familyIncomeLimit('couple', 5)).toBe(200_000)
  })
  it('allows deductions at the limit and removes them one euro above', () => {
    const family: Partial<SalaryInput> = { household: 'couple', children: 2, housingCost: 9_000, energyCost: 3_000 }
    const at = run({ ...family, otherFamilyIncome: 40_000 })
    expect([at.childDeduction, at.housingDeduction, at.energyDeduction]).toEqual([2_250, 2_000, 1_000])
    const above = run({ ...family, otherFamilyIncome: 40_001 })
    expect([above.childDeduction, above.housingDeduction, above.energyDeduction]).toEqual([0, 0, 0])
  })
  it('applies the €40,000 limit to a single person', () => {
    expect(run({ grossAnnual: 40_000, housingCost: 1_500 }).housingDeduction).toBe(1_500)
    expect(run({ grossAnnual: 40_001, housingCost: 1_500 }).housingDeduction).toBe(0)
  })
  it('caps home insurance at €500', () => expect(run({ homeInsurance: 900 }).homeInsuranceDeduction).toBe(500))
})

describe('voluntary contributions', () => {
  it('limits pension to 10% of pay, medical fund to 2% and life premium to 7% of the sum insured', () => {
    expect(run({ pensionContribution: 20_000 }).contributionsClaimed).toBe(12_870)
    expect(run({ medicalFund: 5_000 }).contributionsClaimed).toBe(8_070)
    expect(run({ lifePremium: 5_000, lifeSumInsured: 10_000 }).contributionsClaimed).toBe(7_570)
  })
  it('limits the total to one fifth of income', () => {
    expect(run({ pensionContribution: 20_000 }).contributionsDeducted).toBe(12_000)
  })
})

describe('edge cases', () => {
  it('handles zero, negative and invalid pay', () => {
    for (const grossAnnual of [0, -10, Number.NaN, Number.POSITIVE_INFINITY]) {
      const r = run({ grossAnnual })
      expect(r.net).toBe(0)
      expect(r.effectiveTaxRate).toBe(0)
    }
  })
  it('handles very large pay', () => expect(run({ grossAnnual: 50_000_000 }).net).toBeGreaterThan(32_000_000))
  it('splits pay into 13 payments', () => {
    const r = run({ payments: 13 })
    expect(r.netPerPayment).toBe(3_483.92)
    expect(r.net).toBe(45_291)
  })
  it('works out a part year on pay for that year only', () => {
    const r = run({ monthsWorked: 6 })
    expect(r.gross).toBe(30_000)
    expect(r.socialInsurance).toBe(2_640)
    expect(r.taxableIncome).toBe(26_565)
    expect(r.incomeTax).toBe(913)
  })
  it('says what is kept from the next €100', () => {
    // 100 − 8.80 − 2.65 − 30% of (100 − 11.45)
    expect(run().keepFromNext100).toBeCloseTo(61.98, 1)
  })
})

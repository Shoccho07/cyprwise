import { describe, expect, it } from 'vitest'
import {
  assessDomicile,
  calculateAlternative,
  calculateFounder,
  projectTenYears,
  type FounderInput,
} from '../features/founder/engine'

const base: FounderInput = {
  year: 2026,
  profit: 100_000,
  profitPeriod: 'from2026',
  dividends: null,
  bankInterest: 0,
  bondInterest: 0,
  rent: 0,
  otherIncome: 0,
}

describe('company and dividend tax worked by hand', () => {
  it('non-dom, €100,000 profit fully paid out', () => {
    const r = calculateFounder(base, 'nonDom')
    expect([r.corporateTax, r.profitAfterTax, r.sdc, r.gesy]).toEqual([15_000, 85_000, 0, 2_252.5])
    expect(r.netDividend).toBe(82_747.5)
  })
  it('domiciled, €100,000 profit fully paid out', () => {
    const r = calculateFounder(base, 'domiciled')
    expect(r.sdcOnDividends).toBe(4_250)
    expect(r.netDividend).toBe(78_497.5)
  })
  it('uses 12.5% and 17% for profits from before 2026', () => {
    const r = calculateFounder({ ...base, profitPeriod: 'before2026' }, 'domiciled')
    expect([r.corporateTax, r.sdcOnDividends, r.gesy]).toEqual([12_500, 14_875, 2_318.75])
    expect(r.netDividend).toBe(70_306.25)
  })
  it('keeps undistributed profit in the company', () => {
    const r = calculateFounder({ ...base, dividends: 40_000 }, 'nonDom')
    expect(r.retainedInCompany).toBe(45_000)
    expect(r.totalRetained).toBe(83_940)
  })
  it('never pays out more than the profit after tax', () => {
    const r = calculateFounder({ ...base, dividends: 90_000 }, 'nonDom')
    expect(r.dividends).toBe(85_000)
    expect(r.dividendsWereLimited).toBe(true)
  })
  it('gives zero for a loss', () => expect(calculateFounder({ ...base, profit: -5_000 }, 'nonDom').totalRetained).toBe(0))
})

describe('GESY cap across all income', () => {
  it('stops at €180,000 of dividends', () => {
    expect(calculateFounder({ ...base, profit: 500_000 }, 'nonDom').gesy).toBe(4_770)
  })
  it('lets other income use the cap first', () => {
    const r = calculateFounder({ ...base, otherIncome: 150_000 }, 'nonDom')
    expect(r.gesy).toBe(795)
    expect(calculateFounder({ ...base, otherIncome: 200_000 }, 'nonDom').gesy).toBe(0)
  })
})

describe('interest and rent', () => {
  it('charges 17% and 3% on interest only when domiciled', () => {
    const input = { ...base, profit: 0, bankInterest: 1_000, bondInterest: 1_000 }
    expect(calculateFounder(input, 'domiciled').sdcOnInterest).toBe(200)
    expect(calculateFounder(input, 'nonDom').sdcOnInterest).toBe(0)
  })
  it('taxes 80% of rent on top of other income, without SDC', () => {
    const r = calculateFounder({ ...base, profit: 0, rent: 12_000, otherIncome: 32_000 }, 'domiciled')
    expect(r.taxableRent).toBe(9_600)
    expect(r.incomeTaxOnRent).toBe(2_400)
    expect(r.sdc).toBe(0)
    expect(r.gesy).toBe(318)
  })
  it('leaves small rent inside the tax-free band', () => {
    expect(calculateFounder({ ...base, profit: 0, rent: 12_000 }, 'nonDom').incomeTaxOnRent).toBe(0)
  })
})

describe('domicile', () => {
  it('ends non-dom status at 17 of 20 years', () => {
    expect(assessDomicile({ originCyprus: false, yearsResident: 16 })).toBe('nonDom')
    expect(assessDomicile({ originCyprus: false, yearsResident: 17 })).toBe('domiciled')
  })
  it('sends a Cyprus domicile of origin to an adviser', () => {
    expect(assessDomicile({ originCyprus: true, yearsResident: 0 })).toBe('adviser')
    expect(assessDomicile({ originCyprus: null, yearsResident: 3 })).toBe('incomplete')
  })
})

describe('ten-year view', () => {
  it('repeats the first year when nothing changes', () => {
    const years = projectTenYears(base, 'nonDom', { profitGrowth: 0, yearsAlreadyResident: 0 })
    expect(years).toHaveLength(10)
    expect(years[9]?.cumulative).toBe(827_475)
  })
  it('switches to domiciled when 17 years are reached', () => {
    const years = projectTenYears(base, 'nonDom', { profitGrowth: 0, yearsAlreadyResident: 12 })
    expect(years[4]?.domicile).toBe('nonDom')
    expect(years[5]?.domicile).toBe('domiciled')
    expect(years[5]?.totalRetained).toBe(78_497.5)
  })
  it('compounds growth and moves old profits to new rules after the first year', () => {
    const years = projectTenYears({ ...base, profitPeriod: 'before2026' }, 'domiciled', {
      profitGrowth: 0.1,
      yearsAlreadyResident: 0,
    })
    expect(years[0]?.totalRetained).toBe(70_306.25)
    expect(years[1]?.profit).toBe(110_000)
    expect(years[1]?.totalRetained).toBe(86_347.25)
  })
})

describe('user-defined comparison', () => {
  it('uses the same profit and payout share', () => {
    const r = calculateAlternative(100_000, 0.5, { corporateRate: 0.25, dividendRate: 0.2, socialRate: 0 })
    expect(r).toMatchObject({ corporateTax: 25_000, dividends: 37_500, netDividend: 30_000, totalRetained: 67_500 })
  })
  it('limits rates to between 0% and 100%', () => {
    expect(calculateAlternative(100, 1, { corporateRate: 4, dividendRate: 0, socialRate: 0 }).totalRetained).toBe(0)
  })
})

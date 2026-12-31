import { describe, expect, it } from 'vitest'
import { EXPENSE_SPLIT, RENTS } from '../data/costOfLiving'
import { GUIDES } from '../data/guides'
import { CHECKLIST } from '../data/checklist'
import { SOURCES } from '../data/sources'
import { TAX_RULES } from '../data/taxRules'
import { benchmarkCosts, calculateBudget } from '../features/relocation/engine'
import { formatEuro, parseAmount } from '../utils/money'
import { mergeStored } from '../utils/storage'

describe('reading typed amounts', () => {
  it.each([
    ['60000', 60_000],
    ['60,000', 60_000],
    ['60.000', 60_000],
    ['€ 60 000', 60_000],
    ['1,234.56', 1_234.56],
    ['1.234,56', 1_234.56],
    ['1.234.567', 1_234_567],
    ['12,5', 12.5],
    ['0.125', 0.125],
    ['-50', -50],
  ])('%s', (text, value) => expect(parseAmount(text)).toBe(value))
  it('separates empty from invalid', () => {
    expect(parseAmount('  ')).toBeNull()
    expect(parseAmount('abc')).toBeNaN()
    expect(parseAmount('1,2,3')).toBeNaN()
    expect(parseAmount('.')).toBeNaN()
  })
})

describe('formatting', () => {
  it('shows euro without a negative zero', () => {
    expect(formatEuro(1234.5, { cents: true })).toBe('€1,234.50')
    expect(formatEuro(-0.2)).toBe('€0')
  })
})

describe('cost of living', () => {
  const choices = { home: 'apartment', household: 'family', schoolChildren: 0 } as const
  it('uses the sourced rent and the survey average', () => {
    const costs = benchmarkCosts('limassol', choices)
    expect(costs.rent).toBe(RENTS.limassol.apartment)
    const { utilities, ...survey } = costs.expenses
    // €44,548 × 72.5% ÷ 12
    expect(Object.values(survey).reduce((a, b) => a + b, 0)).toBeCloseTo(2_691, -1)
    expect(utilities).toBe(260)
  })
  it('splits totals into shares that add up to 1', () => {
    expect(Object.values(EXPENSE_SPLIT).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10)
  })
  it('works out surplus and shortfall', () => {
    const costs = benchmarkCosts('nicosia', choices)
    const budget = calculateBudget(1_000, costs)
    expect(budget.surplus).toBeLessThan(0)
    expect(budget.annualSurplus).toBeCloseTo(budget.surplus * 12, 2)
    expect(calculateBudget(0, costs).rentShare).toBeNull()
  })
})

describe('content integrity', () => {
  const ruleIds = new Set(TAX_RULES.map((rule) => rule.id))
  it('gives every rule a unique id, a source and a check date', () => {
    expect(ruleIds.size).toBe(TAX_RULES.length)
    for (const rule of TAX_RULES) {
      expect(rule.sources.length).toBeGreaterThan(0)
      expect(rule.verifiedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      for (const id of rule.sources) expect(SOURCES.some((source) => source.id === id)).toBe(true)
    }
  })
  it('explains every rule that needs checking', () => {
    for (const rule of TAX_RULES) if (rule.status === 'REQUIRES_VERIFICATION') expect(rule.note).toBeTruthy()
  })
  it('links guides only to rules that exist', () => {
    for (const guide of GUIDES) for (const id of guide.rules) expect(ruleIds.has(id)).toBe(true)
  })
  it('gives every checklist task a unique id', () => {
    expect(new Set(CHECKLIST.map((task) => task.id)).size).toBe(CHECKLIST.length)
  })
  it('uses secure links only', () => {
    for (const source of SOURCES) expect(source.url.startsWith('https://')).toBe(true)
  })
})

describe('restoring saved answers', () => {
  const defaults = { pay: 100 as number | null, name: 'a', open: false }
  it('keeps valid values and drops the rest', () => {
    expect(mergeStored(defaults, { pay: 200, name: 5, open: true, extra: 1 })).toEqual({ pay: 200, name: 'a', open: true })
    expect(mergeStored(defaults, 'broken')).toEqual(defaults)
    expect(mergeStored(defaults, { pay: null })).toEqual({ ...defaults, pay: null })
  })
})

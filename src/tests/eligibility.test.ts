import { describe, expect, it } from 'vitest'
import {
  assessAll,
  assessFifty,
  assessTwenty,
  assessTwentyFive,
  monthsWorkedInYear,
  type EligibilityAnswers,
} from '../features/salary/eligibility'

const newcomer: EligibilityAnswers = {
  startDate: '2026-03-01',
  yearsAway: '15plus',
  priorWork: 'never',
  abroadThreeYears: 'yes',
  formerResident: 'no',
  degree: 'yes',
  monthsAbroad: '84',
}
const unanswered: EligibilityAnswers = {
  startDate: null,
  yearsAway: null,
  priorWork: null,
  abroadThreeYears: null,
  formerResident: null,
  degree: null,
  monthsAbroad: null,
}

describe('50% exemption', () => {
  it('needs more than €55,000, not exactly €55,000', () => {
    expect(assessFifty(newcomer, 55_000, 2026).status).toBe('no')
    expect(assessFifty(newcomer, 55_001, 2026).status).toBe('likely')
  })
  it('never follows from salary alone', () => {
    expect(assessFifty(unanswered, 120_000, 2026).status).toBe('incomplete')
  })
  it('needs 15 years away and no Cyprus job in that time', () => {
    expect(assessFifty({ ...newcomer, yearsAway: '10to14' }, 80_000, 2026).status).toBe('no')
    expect(assessFifty({ ...newcomer, priorWork: 'within15' }, 80_000, 2026).status).toBe('no')
    expect(assessFifty({ ...newcomer, priorWork: 'over15' }, 80_000, 2026).status).toBe('likely')
  })
  it('sends transitional cases to an adviser', () => {
    const early = { ...newcomer, startDate: '2023-02-01', yearsAway: '10to14' as const }
    expect(assessFifty(early, 80_000, 2026).status).toBe('check')
    expect(assessFifty({ ...newcomer, startDate: '2019-05-01' }, 80_000, 2026).status).toBe('check')
  })
  it('does not apply before the job starts', () => {
    expect(assessFifty({ ...newcomer, startDate: '2027-02-01' }, 80_000, 2026).status).toBe('no')
  })
})

describe('20% exemption', () => {
  it('starts the year after employment begins', () => {
    expect(assessTwenty(newcomer, 2026, 'no').status).toBe('no')
    expect(assessTwenty(newcomer, 2027, 'no').status).toBe('likely')
  })
  it('ends after seven tax years', () => {
    expect(assessTwenty({ ...newcomer, startDate: '2022-09-01' }, 2027, 'no').status).toBe('likely')
  })
  it('is not offered together with the 50% exemption', () => {
    const results = assessAll({ ...newcomer, startDate: '2025-03-01' }, 80_000, 2026)
    expect(results.find((r) => r.id === 'fifty')?.status).toBe('likely')
    expect(results.find((r) => r.id === 'twenty')?.status).toBe('no')
  })
  it('needs three years of work abroad and a first job in Cyprus', () => {
    expect(assessTwenty({ ...newcomer, abroadThreeYears: 'no' }, 2027, 'no').status).toBe('no')
    expect(assessTwenty({ ...newcomer, priorWork: 'over15' }, 2027, 'no').status).toBe('no')
  })
})

describe('25% exemption', () => {
  const returning = { ...newcomer, formerResident: 'yes' as const, yearsAway: '7to9' as const }
  it('needs former residence, seven years away and more than €30,000', () => {
    expect(assessTwentyFive(returning, 40_000, 2026).status).toBe('likely')
    expect(assessTwentyFive(returning, 30_000, 2026).status).toBe('no')
    expect(assessTwentyFive({ ...returning, formerResident: 'no' }, 40_000, 2026).status).toBe('no')
    expect(assessTwentyFive({ ...returning, yearsAway: 'under7' }, 40_000, 2026).status).toBe('no')
  })
  it('needs longer work abroad without a degree', () => {
    const shorter = { ...returning, monthsAbroad: '36to83' as const }
    expect(assessTwentyFive(shorter, 40_000, 2026).status).toBe('likely')
    expect(assessTwentyFive({ ...shorter, degree: 'no' }, 40_000, 2026).status).toBe('no')
    expect(assessTwentyFive({ ...shorter, degree: null }, 40_000, 2026).status).toBe('incomplete')
  })
  it('does not apply to work that began before 2025', () => {
    expect(assessTwentyFive({ ...returning, startDate: '2024-06-01' }, 40_000, 2026).status).toBe('no')
  })
})

describe('months worked', () => {
  it('counts full years, part years and years before the start', () => {
    expect(monthsWorkedInYear(null, 2026)).toBe(12)
    expect(monthsWorkedInYear('2025-06-01', 2026)).toBe(12)
    expect(monthsWorkedInYear('2026-07-01', 2026)).toBe(6)
    expect(monthsWorkedInYear('2026-06-16', 2026)).toBeCloseTo(6.5, 5)
    expect(monthsWorkedInYear('2027-01-01', 2026)).toBe(0)
  })
  it('ignores impossible dates', () => expect(monthsWorkedInYear('2026-02-31', 2026)).toBe(12))
})

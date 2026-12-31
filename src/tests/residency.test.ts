import { describe, expect, it } from 'vitest'
import { assessResidency, countDays, validateStay, type ResidencyAnswers, type Stay } from '../features/residency/engine'

let next = 0
const stay = (arrival: string, departure: string | null): Stay => ({ id: `s${next++}`, arrival, departure })
const total = (year: number, ...stays: Stay[]) => countDays(stays, year).total

describe('statutory day counting', () => {
  it('counts the arrival day and not the departure day', () => {
    expect(total(2026, stay('2026-03-01', '2026-03-05'))).toBe(4)
  })
  it('counts a same-day visit as one day in Cyprus', () => {
    expect(total(2026, stay('2026-03-01', '2026-03-01'))).toBe(1)
  })
  it('counts a same-day trip abroad as one day outside', () => {
    expect(total(2026, stay('2026-03-01', '2026-03-10'), stay('2026-03-10', '2026-03-20'))).toBe(18)
  })
  it('counts days either side of a trip abroad', () => {
    expect(total(2026, stay('2026-03-01', '2026-03-10'), stay('2026-03-12', '2026-03-20'))).toBe(17)
  })
})

describe('overlaps and duplicates', () => {
  it('never counts a day twice', () => {
    const result = countDays([stay('2026-03-01', '2026-03-10'), stay('2026-03-05', '2026-03-15')], 2026)
    expect(result.total).toBe(14)
    expect(result.overlapping).toHaveLength(2)
  })
  it('handles a stay inside another, in any order', () => {
    expect(total(2026, stay('2026-03-05', '2026-03-06'), stay('2026-03-01', '2026-03-31'))).toBe(30)
  })
  it('counts a repeated same-day visit once', () => {
    expect(total(2026, stay('2026-03-01', '2026-03-01'), stay('2026-03-01', '2026-03-01'))).toBe(1)
  })
  it('does not treat back-to-back stays as an overlap', () => {
    expect(countDays([stay('2026-03-01', '2026-03-10'), stay('2026-03-10', '2026-03-20')], 2026).overlapping).toEqual([])
  })
})

describe('year boundaries', () => {
  it('splits a stay between two tax years', () => {
    const winter = stay('2026-12-30', '2027-01-03')
    expect(total(2026, winter)).toBe(2)
    expect(total(2027, winter)).toBe(2)
  })
  it('counts an open stay to the end of the year', () => {
    expect(total(2026, stay('2026-12-01', null))).toBe(31)
    expect(total(2027, stay('2026-12-01', null))).toBe(365)
  })
  it('knows leap years', () => {
    expect(total(2028, stay('2028-01-01', null))).toBe(366)
    expect(total(2028, stay('2028-02-28', '2028-03-01'))).toBe(2)
    expect(countDays([], 2028).months).toHaveLength(12)
  })
  it('puts days in the right month', () => {
    const months = countDays([stay('2026-01-30', '2026-02-03')], 2026).months
    expect(months.slice(0, 3)).toEqual([2, 2, 0])
  })
})

describe('invalid dates', () => {
  it('reports the problem and ignores the entry', () => {
    expect(validateStay({ arrival: '', departure: null })).toBe('arrivalMissing')
    expect(validateStay({ arrival: '2026-02-30', departure: null })).toBe('arrivalMissing')
    expect(validateStay({ arrival: '2026-03-01', departure: '2026-13-01' })).toBe('departureInvalid')
    expect(validateStay({ arrival: '2026-03-05', departure: '2026-03-01' })).toBe('departureBeforeArrival')
    expect(total(2026, stay('2026-03-05', '2026-03-01'))).toBe(0)
  })
})

describe('residency rules', () => {
  const met: ResidencyAnswers = { otherCountryDays: 120, cyprusTie: 'employment', tieEnded: false, home: 'rented' }
  it('needs 184 days, because 183 is not more than 183', () => {
    expect(assessResidency(183, { ...met, home: 'none' }).route).toBe('none')
    expect(assessResidency(184, { ...met, home: 'none' }).route).toBe('183')
  })
  it('needs all four conditions for the 60-day rule', () => {
    expect(assessResidency(60, met).route).toBe('60')
    expect(assessResidency(59, met).route).toBe('none')
    expect(assessResidency(60, { ...met, otherCountryDays: 184 }).route).toBe('none')
    expect(assessResidency(60, { ...met, otherCountryDays: 183 }).route).toBe('60')
    expect(assessResidency(60, { ...met, cyprusTie: 'none' }).route).toBe('none')
    expect(assessResidency(60, { ...met, home: 'none' }).route).toBe('none')
  })
  it('fails when the job or business ended during the year', () => {
    expect(assessResidency(100, { ...met, tieEnded: true }).route).toBe('none')
  })
  it('asks for missing answers instead of guessing', () => {
    expect(assessResidency(100, { ...met, home: null }).route).toBe('incomplete')
  })
})

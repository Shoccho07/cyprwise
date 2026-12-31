import { RESIDENCY } from '../../data/taxParameters'

export interface Stay {
  id: string
  /** YYYY-MM-DD */
  arrival: string
  /** YYYY-MM-DD, or null while still in Cyprus. Open stays count to the end of the year. */
  departure: string | null
}

const DAY = 86_400_000

/** Days since 1970 in UTC, so daylight saving can never shift a date. */
export function toDayNumber(iso: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null
  const time = Date.parse(`${iso}T00:00:00Z`)
  if (!Number.isFinite(time)) return null
  return new Date(time).toISOString().slice(0, 10) === iso ? time / DAY : null
}

export function fromDayNumber(day: number): string {
  return new Date(day * DAY).toISOString().slice(0, 10)
}

export type StayError = 'arrivalMissing' | 'departureInvalid' | 'departureBeforeArrival'

export function validateStay(stay: Pick<Stay, 'arrival' | 'departure'>): StayError | null {
  const arrival = toDayNumber(stay.arrival)
  if (arrival === null) return 'arrivalMissing'
  if (stay.departure === null) return null
  const departure = toDayNumber(stay.departure)
  if (departure === null) return 'departureInvalid'
  return departure < arrival ? 'departureBeforeArrival' : null
}

export interface DayCount {
  daysInYear: number
  total: number
  /** Index 0 is 1 January. true means the day counts as a day in Cyprus. */
  days: boolean[]
  /** Twelve monthly totals. */
  months: number[]
  /** Ids of stays that overlap another stay. */
  overlapping: string[]
}

/**
 * Counts days in Cyprus with the four statutory rules:
 * arrival day in, departure day out, a same-day visit in, a same-day trip abroad out.
 * Overlapping stays are merged first, so no day is ever counted twice.
 */
export function countDays(stays: readonly Stay[], year: number): DayCount {
  const first = Date.UTC(year, 0, 1) / DAY
  const next = Date.UTC(year + 1, 0, 1) / DAY
  const daysInYear = next - first

  const valid = stays
    .filter((stay) => validateStay(stay) === null)
    .map((stay) => ({
      id: stay.id,
      from: toDayNumber(stay.arrival) as number,
      to: stay.departure === null ? Number.POSITIVE_INFINITY : (toDayNumber(stay.departure) as number),
    }))
    .sort((a, b) => a.from - b.from || a.to - b.to)

  const overlapping = new Set<string>()
  const merged: { from: number; to: number }[] = []
  let widest: { id: string; to: number } | null = null
  for (const stay of valid) {
    const last = merged[merged.length - 1]
    const duplicateVisit = last && last.from === last.to && stay.from === last.from
    if (last && (stay.from < last.to || duplicateVisit)) {
      overlapping.add(stay.id)
      if (widest) overlapping.add(widest.id)
      last.to = Math.max(last.to, stay.to)
    } else {
      merged.push({ from: stay.from, to: stay.to })
      widest = null
    }
    if (!widest || stay.to > widest.to) widest = { id: stay.id, to: stay.to }
  }

  const days = new Array<boolean>(daysInYear).fill(false)
  const mark = (day: number, value: boolean) => {
    if (day >= first && day < next) days[day - first] = value
  }
  for (const { from, to } of merged) {
    if (from === to) mark(from, true)
    for (let day = Math.max(from, first); day < Math.min(to, next); day++) mark(day, true)
  }
  // Left and came back on the same day: the law treats that day as spent outside Cyprus.
  merged.forEach((stay, index) => {
    const following = merged[index + 1]
    if (following && stay.to === following.from && stay.from !== stay.to) mark(stay.to, false)
  })

  const months = Array.from({ length: 12 }, (_, month) => {
    const start = Date.UTC(year, month, 1) / DAY - first
    const end = Date.UTC(year, month + 1, 1) / DAY - first
    return days.slice(start, end).filter(Boolean).length
  })

  return { daysInYear, total: days.filter(Boolean).length, days, months, overlapping: [...overlapping] }
}

export interface ResidencyAnswers {
  otherCountryDays: number | null
  cyprusTie: 'business' | 'employment' | 'office' | 'none' | null
  tieEnded: boolean | null
  home: 'owned' | 'rented' | 'none' | null
}

export interface ResidencyCondition {
  id: 'days' | 'other' | 'tie' | 'home'
  label: string
  met: boolean | null
  help: string
}

export interface ResidencyAssessment {
  route: '183' | '60' | 'none' | 'incomplete'
  by183: boolean
  conditions: ResidencyCondition[]
}

export function assessResidency(cyprusDays: number, answers: ResidencyAnswers): ResidencyAssessment {
  const by183 = cyprusDays >= RESIDENCY.fullYearDays
  const missingDays = RESIDENCY.shortStayDays - cyprusDays
  const tie = answers.cyprusTie
  const tieMet = tie === null ? null : tie === 'none' ? false : answers.tieEnded === null ? null : !answers.tieEnded

  const conditions: ResidencyCondition[] = [
    {
      id: 'days',
      label: 'At least 60 days in Cyprus',
      met: cyprusDays >= RESIDENCY.shortStayDays,
      help: missingDays > 0 ? `You need ${missingDays} more ${missingDays === 1 ? 'day' : 'days'}.` : `You have ${cyprusDays}.`,
    },
    {
      id: 'other',
      label: 'No more than 183 days in any other single country',
      met: answers.otherCountryDays === null ? null : answers.otherCountryDays <= RESIDENCY.otherCountryMaxDays,
      help:
        answers.otherCountryDays === null
          ? 'Tell us the most days you spend in one other country.'
          : `Your highest total elsewhere is ${answers.otherCountryDays}.`,
    },
    {
      id: 'tie',
      label: 'A business, job or company office in Cyprus',
      met: tieMet,
      help:
        tieMet === null
          ? 'Tell us about your work in Cyprus.'
          : tieMet
            ? 'It must not end during the year.'
            : tie === 'none'
              ? 'You need one of these during the year.'
              : 'It ended during the year, so this rule does not apply for that year.',
    },
    {
      id: 'home',
      label: 'A permanent home in Cyprus',
      met: answers.home === null ? null : answers.home !== 'none',
      help: 'Owned or rented both count.',
    },
  ]

  const route = by183
    ? '183'
    : conditions.every((c) => c.met === true)
      ? '60'
      : conditions.some((c) => c.met === false)
        ? 'none'
        : 'incomplete'
  return { route, by183, conditions }
}

import type { Nationality, WorkType } from './checklist'

export interface Deadline {
  id: string
  /** YYYY-MM-DD */
  date: string
  title: string
  detail: string
}

const iso = (year: number, month: number, day: number) => new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10)

/** Same day some months later, or the last day of that month when it is shorter. */
export function addMonths(date: string, months: number): string {
  const [year = 0, month = 1, day = 1] = date.split('-').map(Number)
  const lastDay = new Date(Date.UTC(year, month - 1 + months + 1, 0)).getUTCDate()
  return iso(year, month + months, Math.min(day, lastDay))
}

/** Dates that follow from the day you move. Only rules in our register or on gov.cy are used. */
export function deadlinesFor({ moveDate, nationality, work }: { moveDate: string; nationality: Nationality; work: WorkType }): Deadline[] {
  const year = Number(moveDate.slice(0, 4))
  const list: Deadline[] = []
  if (nationality === 'eu') {
    list.push({
      id: 'meu1',
      date: addMonths(moveDate, 4),
      title: 'Last day to apply for your registration certificate (MEU1)',
      detail: 'EU citizens who stay longer than three months apply within four months of arriving. Book the appointment early.',
    })
  }
  list.push(
    {
      id: 'days',
      // Someone who arrives in the last weeks of a year checks the next one.
      date: iso(moveDate.slice(5) > '10-01' ? year + 1 : year, 10, 1),
      title: 'Check your day count for the year',
      detail: 'Compare your days with the 60-day and 183-day rules while you can still change your plans.',
    },
    ...(work === 'other'
      ? []
      : [
          {
            id: 'tf59',
            date: iso(year + 1, 1, 15),
            title: 'Give payroll your deductions form for the new year (T.F.59)',
            detail: 'It covers children, rent or mortgage interest, insurance and new-arrival exemptions. 15 January is our reminder and not a legal deadline.',
          },
        ]),
    {
      id: 'return',
      date: iso(year + 1, 7, 31),
      title: `File your personal tax return for ${year}`,
      detail: 'Most residents aged 25 to 70 file even with no tax to pay. People who must prepare accounts have until 31 January of the next year.',
    },
  )
  if (work === 'founder') {
    list.push({
      id: 'company-return',
      date: iso(year + 2, 1, 31),
      title: `Company tax return for ${year}`,
      detail: 'Provisional tax is paid during the year itself, so agree a calendar with your accountant first.',
    })
  }
  return list.sort((a, b) => a.date.localeCompare(b.date))
}

const escape = (text: string) => text.replace(/[\\;,]/g, (char) => `\\${char}`).replaceAll('\n', '\\n')

/** Calendar lines may hold 75 bytes, so longer ones continue on the next line. */
function fold(line: string): string {
  const parts: string[] = []
  let current = ''
  for (const char of line) {
    if (new TextEncoder().encode(current + char).length > 73) {
      parts.push(current)
      current = ''
    }
    current += char
  }
  return [...parts, current].join('\r\n ')
}

/** A calendar file with a reminder two weeks before each date. */
export function toCalendar(deadlines: Deadline[], now = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]|\.\d{3}/g, '')
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Cyprwise//Deadlines//EN',
    ...deadlines.flatMap((entry) => [
      'BEGIN:VEVENT',
      `UID:${entry.id}-${entry.date}@cyprwise`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${entry.date.replaceAll('-', '')}`,
      `SUMMARY:${escape(entry.title)}`,
      `DESCRIPTION:${escape(`${entry.detail} Check the official page before you act.`)}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escape(entry.title)}`,
      'TRIGGER:-P14D',
      'END:VALARM',
      'END:VEVENT',
    ]),
    'END:VCALENDAR',
  ]
    .map(fold)
    .join('\r\n')
    .concat('\r\n')
}

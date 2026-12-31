import { CalendarPlus } from 'lucide-react'
import { IS_PREVIEW_FILE } from '../../config/business'
import { toCalendar, type Deadline } from '../../data/deadlines'
import { formatDate } from '../layout/Footer'

export function DeadlineList({ deadlines }: { deadlines: Deadline[] }) {
  return (
    <ol className="mt-4">
      {deadlines.map((entry) => (
        <li key={entry.id} className="grid gap-x-6 gap-y-0.5 border-t border-line py-3.5 sm:grid-cols-[10.5rem_1fr]">
          <time dateTime={entry.date} className="num font-bold text-navy">
            {formatDate(entry.date)}
          </time>
          <div>
            <p className="font-semibold">{entry.title}</p>
            <p className="text-[0.95rem] text-muted">{entry.detail}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}

/** Makes the calendar file in the browser. Nothing is sent and no account is needed. */
export function CalendarButton({ deadlines }: { deadlines: Deadline[] }) {
  // Embedded previews block downloads.
  if (IS_PREVIEW_FILE) return <p className="text-sm text-muted">The calendar file works on the published site.</p>
  return (
    <button
      type="button"
      className="btn btn-quiet"
      onClick={() => {
        const url = URL.createObjectURL(new Blob([toCalendar(deadlines)], { type: 'text/calendar' }))
        const link = document.createElement('a')
        link.href = url
        link.download = 'cyprus-deadlines.ics'
        link.click()
        window.setTimeout(() => URL.revokeObjectURL(url), 1_000)
      }}
    >
      <CalendarPlus size={18} aria-hidden />
      Add to my calendar
    </button>
  )
}

import type { BandResult } from '../../features/salary/engine'
import { formatEuro, formatPercent } from '../../utils/money'

export interface Segment {
  label: string
  value: number
  color: string
}

const describe = (segments: Segment[]) => {
  const total = segments.reduce((sum, s) => sum + s.value, 0)
  return segments
    .filter((s) => s.value > 0)
    .map((s) => `${s.label} ${formatEuro(s.value)}, ${formatPercent(total ? s.value / total : 0)}`)
    .join('. ')
}

/** One bar, split in proportion. `max` lets several bars share a scale. */
export function SplitBar({
  segments,
  max,
  height = 28,
  name,
}: {
  segments: Segment[]
  max?: number
  height?: number
  name: string
}) {
  const shown = segments.filter((segment) => segment.value > 0)
  const total = shown.reduce((sum, segment) => sum + segment.value, 0)
  const scale = Math.max(max ?? total, 1)
  const width = 1000
  const gap = 4
  let x = 0
  return (
    <svg
      role="img"
      aria-label={`${name}. ${describe(segments)}`}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className="block w-full overflow-hidden rounded-md"
      style={{ height }}
    >
      <rect width={width} height={height} fill="var(--chart-track)" opacity={max ? 0.6 : 0} />
      {shown.map((segment, index) => {
        const size = (segment.value / scale) * width
        const start = x
        x += size
        const last = index === shown.length - 1
        return (
          <rect
            key={segment.label}
            x={start}
            width={Math.max(size - (last ? 0 : gap), 2)}
            height={height}
            fill={segment.color}
            style={{ fill: segment.color }}
          >
            <title>{`${segment.label}: ${formatEuro(segment.value)}`}</title>
          </rect>
        )
      })}
    </svg>
  )
}

export function Legend({ segments }: { segments: Segment[] }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
      {segments.map((segment) => (
        <li key={segment.label} className="flex items-center gap-2">
          <span aria-hidden className="size-2.5 rounded-[3px]" style={{ background: segment.color }} />
          {segment.label}
        </li>
      ))}
    </ul>
  )
}

/** Income tax band by band. Each bar shows how much of the band is filled. */
export function BandBreakdown({ bands }: { bands: BandResult[] }) {
  const topBand = bands[bands.length - 1]
  return (
    <table className="w-full text-left">
      <caption className="sr-only">Income tax in each band</caption>
      <thead className="text-sm text-muted">
        <tr>
          <th className="pb-2 font-medium">Band</th>
          <th className="pb-2 text-right font-medium">Income in band</th>
          <th className="pb-2 text-right font-medium">Tax</th>
        </tr>
      </thead>
      <tbody>
        {bands.map((band) => {
          const size = band.to === null ? Math.max(topBand?.income ?? 0, 30_000) : band.to - band.from
          const active = band.income > 0
          return (
            <tr key={band.from} className={`border-t border-line ${active ? '' : 'text-muted'}`}>
              <td className="py-3 pr-3">
                <span className="num font-semibold">{formatPercent(band.rate, 0)}</span>
                <span className="num block text-sm text-muted">
                  {band.to === null ? `Above ${formatEuro(band.from)}` : `${formatEuro(band.from)} to ${formatEuro(band.to)}`}
                </span>
                <svg aria-hidden viewBox="0 0 100 6" preserveAspectRatio="none" className="mt-2 h-1.5 w-full max-w-56">
                  <rect width="100" height="6" rx="1.5" style={{ fill: 'var(--chart-track)' }} />
                  <rect
                    width={Math.min(100, (band.income / size) * 100)}
                    height="6"
                    rx="1.5"
                    style={{ fill: band.rate === 0 ? 'var(--chart-net)' : 'var(--chart-tax)' }}
                  />
                </svg>
              </td>
              <td className="num py-3 text-right align-top">{formatEuro(band.income)}</td>
              <td className="num py-3 pl-3 text-right align-top font-semibold">{formatEuro(band.tax)}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** One row per month, one square per day. Monthly totals double as the text version. */
export function YearCalendar({ year, days, months }: { year: number; days: boolean[]; months: number[] }) {
  let offset = 0
  return (
    <table className="w-full table-fixed border-separate border-spacing-y-[3px]">
      <caption className="sr-only">Days in Cyprus in {year}, by month</caption>
      <colgroup>
        <col className="w-10" />
        <col />
        <col className="w-9" />
      </colgroup>
      <tbody>
        {MONTHS.map((month, index) => {
          const length = new Date(Date.UTC(year, index + 1, 0)).getUTCDate()
          const row = days.slice(offset, offset + length)
          offset += length
          return (
            <tr key={month}>
              <th scope="row" className="text-left text-sm font-medium text-muted">
                {month}
              </th>
              <td className="p-0">
                <svg aria-hidden viewBox="0 0 310 14" preserveAspectRatio="none" className="block h-5 w-full sm:h-6">
                  {row.map((inside, day) => (
                    <rect
                      key={day}
                      x={day * 10}
                      width="8.6"
                      height="14"
                      rx="1.4"
                      style={{ fill: inside ? 'var(--chart-net)' : 'var(--chart-track)' }}
                    >
                      <title>{`${day + 1} ${month} ${year}: ${inside ? 'in Cyprus' : 'outside Cyprus'}`}</title>
                    </rect>
                  ))}
                </svg>
              </td>
              <td className="num text-right text-sm font-semibold">
                {months[index]}
                <span className="sr-only"> days in Cyprus</span>
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

export function ProgressBar({ value, goal, label, color }: { value: number; goal: number; label: string; color?: string }) {
  const done = value >= goal
  const share = goal > 0 ? Math.min(1, value / goal) : 0
  return (
    <div>
      <div className="mb-1.5 flex justify-between gap-3 text-[0.95rem]">
        <span className="font-medium">{label}</span>
        <span className="num font-semibold">
          {value} of {goal}
          {done && <span className="sr-only">, reached</span>}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={goal}
        aria-valuenow={Math.min(value, goal)}
        className="h-2.5 overflow-hidden rounded-full"
        style={{ background: 'var(--chart-track)' }}
      >
        <div
          className="h-full rounded-full transition-[width] duration-300"
          style={{ width: `${share * 100}%`, background: color ?? (done ? 'var(--chart-si)' : 'var(--chart-net)') }}
        />
      </div>
    </div>
  )
}

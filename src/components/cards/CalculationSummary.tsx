import type { ReactNode } from 'react'

export interface SummaryRow {
  label: string
  value: string
  color?: string
  strong?: boolean
  note?: string
}

interface Props {
  title: string
  headline: string | null
  /** Shown instead of the number while an entry is missing. */
  emptyMessage: string
  caption?: ReactNode
  chart?: ReactNode
  rows: SummaryRow[]
  children?: ReactNode
}

/** The answer panel used by every tool: one main figure, a chart, then the lines behind it. */
export function CalculationSummary({ title, headline, emptyMessage, caption, chart, rows, children }: Props) {
  return (
    <section id="result" aria-labelledby="result-title" className="on-deep rounded-panel bg-deep p-6 text-white sm:p-7">
      <h2 id="result-title" className="text-base font-semibold tracking-normal text-on-deep">
        {title}
      </h2>
      <div aria-live="polite" aria-atomic="true">
        {headline ? (
          <p className="num mt-1 text-[2.75rem] leading-tight font-bold tracking-[-0.035em] sm:text-5xl">{headline}</p>
        ) : (
          <p className="mt-2 text-lg">{emptyMessage}</p>
        )}
      </div>
      {headline && (
        <>
          {caption && <div className="mt-1.5 text-on-deep">{caption}</div>}
          {chart && <div className="mt-6">{chart}</div>}
          <dl className="mt-5">
            {rows.map((row) => (
              <div
                key={row.label}
                className={`flex items-baseline justify-between gap-4 border-t border-[#24547d] py-2.5 ${row.strong ? 'font-bold' : ''}`}
              >
                <dt className="flex items-baseline gap-2.5">
                  {row.color && (
                    <span aria-hidden className="size-2.5 shrink-0 rounded-[3px]" style={{ background: row.color }} />
                  )}
                  <span>
                    {row.label}
                    {row.note && <span className="block text-sm font-normal text-on-deep">{row.note}</span>}
                  </span>
                </dt>
                <dd className="num text-right">{row.value}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
      {children && <div className="mt-6">{children}</div>}
    </section>
  )
}

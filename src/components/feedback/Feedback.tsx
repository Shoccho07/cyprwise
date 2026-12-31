import { Check, CircleDashed, ExternalLink as ExternalIcon, Info, TriangleAlert, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { getSource, type SourceId } from '../../data/sources'
import { getRule, STATUS_INFO, type VerificationStatus } from '../../data/taxRules'

export function ExternalLink({ href, children, className = 'link' }: { href: string; children: ReactNode; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
      <ExternalIcon size={14} aria-hidden className="ml-1 inline align-[-1px]" />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'warning'; children: ReactNode }) {
  const warning = tone === 'warning'
  const Icon = warning ? TriangleAlert : Info
  return (
    <div className={`flex gap-3 rounded-control p-4 text-[0.95rem] ${warning ? 'bg-[#fdf3e3]' : 'bg-mist'}`}>
      <Icon size={19} aria-hidden className={`mt-0.5 shrink-0 ${warning ? 'text-copper-ink' : 'text-navy'}`} />
      <div className="prose-text min-w-0">{children}</div>
    </div>
  )
}

/** A condition with an icon and words, so the state never depends on colour alone. */
export function ConditionItem({ met, label, help }: { met: boolean | null; label: string; help?: string | undefined }) {
  const state = met === null ? 'Not answered' : met ? 'Met' : 'Not met'
  const Icon = met === null ? CircleDashed : met ? Check : X
  const tone = met === null ? 'bg-canvas text-muted' : met ? 'bg-[#dcf3ef] text-emerald-ink' : 'bg-[#fbe6e3] text-danger'
  return (
    <li className="flex gap-3 py-2.5">
      <span className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full ${tone}`}>
        <Icon size={15} strokeWidth={2.5} aria-hidden />
      </span>
      <span>
        <span className="sr-only">{state}: </span>
        <span className="font-medium">{label}</span>
        {help && <span className="block text-sm text-muted">{help}</span>}
      </span>
    </li>
  )
}

const STATUS_TONE: Record<VerificationStatus, string> = {
  ENACTED_AND_VERIFIED: 'bg-[#dcf3ef] text-[#0b5f58]',
  OFFICIAL_GUIDANCE: 'bg-mist text-navy',
  PROFESSIONAL_INTERPRETATION: 'bg-[#ece7f6] text-[#573a92]',
  ANNOUNCED_NOT_ENACTED: 'bg-[#fdf3e3] text-[#8a3f06]',
  REQUIRES_VERIFICATION: 'bg-[#fdf3e3] text-[#8a3f06]',
}

export function StatusTag({ status }: { status: VerificationStatus }) {
  return (
    <span className={`inline-block rounded px-2 py-0.5 text-sm font-semibold whitespace-nowrap ${STATUS_TONE[status]}`}>
      {STATUS_INFO[status].label}
    </span>
  )
}

export function uniqueSources(ruleIds: readonly string[]): SourceId[] {
  return [...new Set(ruleIds.flatMap((id) => [...getRule(id).sources]))]
}

export function SourceLinks({ ids }: { ids: readonly SourceId[] }) {
  return (
    <ul className="space-y-2 text-[0.95rem]">
      {ids.map((id) => {
        const source = getSource(id)
        return (
          <li key={id}>
            <ExternalLink href={source.url}>{source.title}</ExternalLink>
            <span className="block text-sm text-muted">{source.publisher}</span>
          </li>
        )
      })}
    </ul>
  )
}

/** The rules behind a result, with status and sources. */
export function RulesUsed({ ids }: { ids: readonly string[] }) {
  return (
    <section aria-labelledby="rules-title">
      <h2 id="rules-title" className="text-2xl">
        Rules and sources behind this page
      </h2>
      <div className="mt-6 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <ul>
          {ids.map((id) => {
            const rule = getRule(id)
            return (
              <li key={id} className="border-t border-line py-3.5">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
                  <h3 className="text-base">{rule.title}</h3>
                  <StatusTag status={rule.status} />
                </div>
                <p className="mt-1 text-[0.95rem]">{rule.value}</p>
                {rule.note && <p className="mt-1 text-sm text-muted">{rule.note}</p>}
              </li>
            )
          })}
        </ul>
        <div>
          <h3 className="mb-3 border-t border-line pt-3.5 text-base">Where they come from</h3>
          <SourceLinks ids={uniqueSources(ids)} />
        </div>
      </div>
    </section>
  )
}

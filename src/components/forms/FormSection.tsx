import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'

interface Props {
  title: string
  description?: string
  children: ReactNode
  /** Collapsed sections keep the first view short. */
  collapsible?: boolean
  defaultOpen?: boolean
}

export function FormSection({ title, description, children, collapsible = false, defaultOpen = false }: Props) {
  if (!collapsible) {
    return (
      <section className="panel p-5 sm:p-7">
        <h2 className="text-xl">{title}</h2>
        {description && <p className="mt-1.5 text-muted">{description}</p>}
        <div className="mt-6 space-y-7">{children}</div>
      </section>
    )
  }
  return (
    <details className="panel" open={defaultOpen}>
      <summary className="flex items-start justify-between gap-4 rounded-panel p-5 hover:bg-mist/50 sm:p-7">
        <div>
          <h2 className="text-xl">{title}</h2>
          {description && <p className="mt-1.5 text-muted">{description}</p>}
        </div>
        <ChevronDown aria-hidden className="details-chevron mt-0.5 shrink-0 text-navy" />
      </summary>
      <div className="space-y-7 px-5 pb-7 sm:px-7">{children}</div>
    </details>
  )
}

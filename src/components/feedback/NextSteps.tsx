import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { BUSINESS, FEATURES, IS_PREVIEW_FILE } from '../../config/business'

export type Source = 'home' | 'salary' | 'founder' | 'mix' | 'residency' | 'cost' | 'checklist' | 'plan' | 'example' | 'guide'

/** A link that is counted by day and page, without any detail about the person. */
export function CountedLink({
  target,
  source,
  className,
  children,
}: {
  target: 'adviser' | 'plan'
  source: Source
  className: string
  children: ReactNode
}) {
  if (IS_PREVIEW_FILE)
    return (
      <Link to={target === 'adviser' ? `/adviser?from=${source}` : '/plan'} className={className}>
        {children}
      </Link>
    )
  return (
    <a href={`/go/${target}?from=${source}`} rel="nofollow" className={className}>
      {children}
    </a>
  )
}

/** Shown under results. Stays hidden until an adviser or the paid plan is set up. */
export function NextSteps({ source, reason }: { source: Source; reason?: string | undefined }) {
  if (!FEATURES.adviserRequests && !FEATURES.plan) return null
  return (
    <section aria-labelledby="next-title" className="no-print border-y-2 border-navy py-8 sm:py-10">
      <h2 id="next-title" className="max-w-3xl text-2xl sm:text-[1.75rem]">
        {reason ?? 'These are estimates. Have them checked before you decide.'}
      </h2>
      <div className={`mt-6 grid gap-x-14 gap-y-8 ${FEATURES.adviserRequests && FEATURES.plan ? 'md:grid-cols-2' : ''}`}>
        {FEATURES.adviserRequests && (
          <div className="max-w-xl">
            <h3 className="text-lg">Check this with a licensed adviser</h3>
            <p className="mt-1.5 text-muted">
              Choose who to ask and which figures to share. Advisers pay Cyprwise a fixed fee for each request.
            </p>
            <CountedLink target="adviser" source={source} className="btn btn-primary mt-4">
              Ask an adviser
            </CountedLink>
          </div>
        )}
        {FEATURES.plan && (
          <div className="max-w-xl">
            <h3 className="text-lg">Get it all in one plan</h3>
            <p className="mt-1.5 text-muted">
              Your scenarios, dates, documents and the questions to ask, ready to print. See your first results free, then €
              {BUSINESS.plan.price} once.
            </p>
            <CountedLink target="plan" source={source} className="btn btn-quiet mt-4">
              Start my relocation plan
            </CountedLink>
          </div>
        )}
      </div>
    </section>
  )
}

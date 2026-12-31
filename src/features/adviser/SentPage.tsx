import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { BUSINESS, FEATURES } from '../../config/business'
import NotFoundPage from '../content/NotFoundPage'

export default function SentPage() {
  const [reference, setReference] = useState<string | null>(null)
  useEffect(() => {
    setReference(/^[A-F0-9]{8}$/.exec(new URLSearchParams(window.location.search).get('ref') ?? '')?.[0] ?? null)
  }, [])
  if (!FEATURES.adviserRequests) return <NotFoundPage />
  return (
    <div className="wrap max-w-3xl py-16 sm:py-20">
      <h1 className="text-4xl sm:text-5xl">Your request is in</h1>
      <p className="mt-5 text-lg">
        The adviser will reply to the email address you gave. {reference && <>Your reference is <strong className="num">{reference}</strong>.</>}
      </p>
      <p className="mt-3 text-muted">
        If you hear nothing within five working days, or want to withdraw your request, write to{' '}
        <a className="link" href={`mailto:${BUSINESS.contactEmail}`}>
          {BUSINESS.contactEmail}
        </a>
        .
      </p>
      <h2 className="mt-12 text-2xl">Get more out of the first call</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5">
        <li>
          <Link className="link" to="/residency-counter">
            Count your days
          </Link>
          , because residency is usually the first question.
        </li>
        <li>
          <Link className="link" to="/relocation-checklist">
            Go through the checklist
          </Link>{' '}
          and note what you have not done yet.
        </li>
      </ul>
    </div>
  )
}

import { Link, useParams } from 'react-router'
import { ExternalLink, RulesUsed } from '../../components/feedback/Feedback'
import { formatDate } from '../../components/layout/Footer'
import { DISCLAIMER } from '../../config/brand'
import { BENCHMARKS } from '../../data/costOfLiving'
import { findGuide, GUIDES } from '../../data/guides'
import { getSource, type SourceId } from '../../data/sources'
import { LAST_VERIFIED } from '../../data/taxParameters'
import NotFoundPage from './NotFoundPage'

export default function GuidePage() {
  const guide = findGuide(useParams()['slug'])
  if (!guide) return <NotFoundPage />
  const others = GUIDES.filter((entry) => entry.slug !== guide.slug).slice(0, 4)
  const priceSources: SourceId[] = Object.values(BENCHMARKS).flatMap((entry) => (entry.source ? [entry.source] : []))

  return (
    <div className="wrap py-10 sm:py-14">
      <nav aria-label="Breadcrumb" className="text-[0.95rem]">
        <Link to="/guides" className="link">
          All tax guides
        </Link>
      </nav>
      <div className="mt-6 grid gap-12 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-20">
        <article className="max-w-[44rem]">
          <h1 className="text-4xl sm:text-5xl">{guide.title}</h1>
          <p className="mt-3 text-sm text-muted">Checked on {formatDate(LAST_VERIFIED)}</p>
          <p className="mt-7 text-xl leading-relaxed font-medium">{guide.answer}</p>
          <Link to={guide.tool.path} className="btn btn-primary mt-6">
            {guide.tool.label}
          </Link>
          {guide.sections.map((section) => (
            <section key={section.heading} className="mt-11">
              <h2 className="text-2xl">{section.heading}</h2>
              <div className="prose-text mt-3 text-[1.05rem]">
                {section.paragraphs?.map((text) => (
                  <p key={text}>{text}</p>
                ))}
                {section.points && (
                  <ul className="list-disc space-y-2 pl-5 marker:text-navy">
                    {section.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          ))}
          <section className="mt-11">
            <h2 className="text-2xl">Common questions</h2>
            <dl className="mt-2">
              {guide.faqs.map((faq) => (
                <div key={faq.question} className="border-t border-line py-5 first:border-0">
                  <dt className="text-lg font-bold">{faq.question}</dt>
                  <dd className="mt-1.5">{faq.answer}</dd>
                </div>
              ))}
            </dl>
          </section>
          <p className="mt-8 border-t border-line pt-5 text-sm text-muted">{DISCLAIMER}</p>
        </article>
        <aside aria-label="More guides" className="no-print">
          <h2 className="text-lg">More guides</h2>
          <ul className="mt-2">
            {others.map((entry) => (
              <li key={entry.slug} className="border-t border-line first:border-0">
                <Link to={`/guides/${entry.slug}`} className="block py-3 font-medium text-navy hover:underline">
                  {entry.title}
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      </div>
      <div className="mt-16">
        {guide.rules.length > 0 ? (
          <RulesUsed ids={guide.rules} />
        ) : (
          <section>
            <h2 className="text-2xl">Sources</h2>
            <ul className="mt-4 space-y-2.5">
              {[...new Set(priceSources)].map((id) => (
                <li key={id}>
                  <ExternalLink href={getSource(id).url}>{getSource(id).title}</ExternalLink>
                  <span className="block text-sm text-muted">{getSource(id).publisher}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  )
}

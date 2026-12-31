import { ExternalLink, SourceLinks, StatusTag } from '../../components/feedback/Feedback'
import { formatDate } from '../../components/layout/Footer'
import { SOURCES } from '../../data/sources'
import { LAST_VERIFIED } from '../../data/taxParameters'
import { STATUS_INFO, TAX_RULES, type VerificationStatus } from '../../data/taxRules'

export default function MethodologyPage() {
  const statuses = Object.keys(STATUS_INFO) as VerificationStatus[]
  return (
    <div className="wrap py-10 sm:py-14">
      <header className="max-w-3xl">
        <h1 className="text-4xl sm:text-5xl">Rules, sources and method</h1>
        <p className="mt-4 text-lg text-muted">
          Everything our calculators rely on, in one place. Last checked on {formatDate(LAST_VERIFIED)}.
        </p>
      </header>

      <section className="mt-12 grid gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="prose-text">
          <h2 className="text-2xl">How we work</h2>
          <p>
            We start from the law and government notices, and use professional firms to interpret them. Every rate sits in one data
            file that both the calculators and this page read, so the text and the maths cannot drift apart.
          </p>
          <p>
            Automated tests cover band edges, ceilings, income limits and day counting. A second formula, written separately, checks
            net salaries from zero to €400,000.
          </p>
          <h2 className="pt-4 text-2xl">What we could not check</h2>
          <p>
            We did not compare every figure with the Greek text in the Official Gazette of 31 December 2025. The consolidated law we
            read was not updated yet, and the Tax Department’s site refused our request for its full guide. For those rules we relied
            on published excerpts and on KPMG, PwC and EY.
          </p>
          <p>We found no enacted change to the income tax bands for 2027. If one is passed, this site needs an update.</p>
        </div>
        <div>
          <h2 className="text-2xl">What each status means</h2>
          <dl className="mt-3">
            {statuses.map((status) => (
              <div key={status} className="border-t border-line py-3.5 first:border-0">
                <dt>
                  <StatusTag status={status} />
                </dt>
                <dd className="mt-1.5 text-[0.95rem] text-muted">{STATUS_INFO[status].meaning}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="mt-16">
        <h2 className="text-3xl">All {TAX_RULES.length} rules</h2>
        <ul className="mt-6">
          {TAX_RULES.map((rule) => (
            <li key={rule.id} id={rule.id} className="grid gap-x-12 gap-y-5 border-t border-line py-8 lg:grid-cols-[1.6fr_1fr]">
              <div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <h3 className="text-xl">{rule.title}</h3>
                  <StatusTag status={rule.status} />
                </div>
                <p className="mt-2 text-muted">{rule.description}</p>
                <p className="mt-3 text-lg leading-snug font-semibold">{rule.value}</p>
                <div className="mt-4 grid gap-5 text-[0.95rem] sm:grid-cols-2">
                  {rule.eligibility.length > 0 && <RuleList title="Who and when" items={rule.eligibility} />}
                  {rule.exceptions.length > 0 && <RuleList title="Exceptions" items={rule.exceptions} />}
                </div>
                {rule.note && <p className="mt-4 text-[0.95rem] text-muted">{rule.note}</p>}
              </div>
              <div className="space-y-3 text-[0.95rem]">
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
                  <dt className="text-muted">Tax years</dt>
                  <dd>{rule.taxYears.join(' and ')}</dd>
                  <dt className="text-muted">Applies to</dt>
                  <dd className="first-letter:uppercase">{rule.incomeType}</dd>
                  <dt className="text-muted">In force from</dt>
                  <dd>{formatDate(rule.effectiveFrom)}</dd>
                  <dt className="text-muted">Checked</dt>
                  <dd>{formatDate(rule.verifiedOn)}</dd>
                </dl>
                <SourceLinks ids={rule.sources} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12">
        <h2 className="text-3xl">Our sources</h2>
        <ul className="mt-6 grid gap-x-14 md:grid-cols-2">
          {SOURCES.map((source) => (
            <li key={source.id} className="border-t border-line py-4">
              <ExternalLink href={source.url}>{source.title}</ExternalLink>
              <p className="text-[0.95rem]">{source.publisher}</p>
              <p className="text-sm text-muted">{source.howRead}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

function RuleList({ title, items }: { title: string; items: readonly string[] }) {
  return (
    <div>
      <h4 className="font-semibold">{title}</h4>
      <ul className="mt-1 list-disc space-y-1 pl-5">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  )
}

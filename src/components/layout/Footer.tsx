import { Link } from 'react-router'
import { asset, BRAND, DISCLAIMER } from '../../config/brand'
import { BUSINESS, FEATURES, HAS_TERMS } from '../../config/business'
import { LAST_VERIFIED } from '../../data/taxParameters'

const COLUMNS: { title: string; links: [string, string][] }[] = [
  {
    title: 'Tools',
    links: [
      ['/non-dom-founder', 'Company and non-dom'],
      ['/salary-or-dividend', 'Salary or dividend'],
      ['/salary-optimizer', 'Net salary'],
      ['/residency-counter', 'Tax residency'],
      ['/cost-of-living', 'Cost of living'],
      ['/relocation-checklist', 'Relocation checklist'],
      ...(FEATURES.plan ? [['/plan', 'Relocation plan'] as [string, string]] : []),
    ],
  },
  {
    title: 'Learn',
    links: [
      ['/examples', 'Worked examples'],
      ['/guides/cyprus-non-dom', 'Non-dom status'],
      ['/guides/expat-tax-exemptions', 'Exemptions for new arrivals'],
      ['/guides/cyprus-60-day-rule', '60-day rule'],
      ['/guides', 'All guides'],
    ],
  },
  {
    title: 'Cyprwise',
    links: [
      ['/about', 'About'],
      ['/methodology', 'Rules and sources'],
      ['/privacy', 'Privacy'],
      ...(HAS_TERMS ? [['/terms', 'Terms'] as [string, string]] : []),
      ...(FEATURES.forAdvisers ? [['/for-advisers', 'For advisers'] as [string, string]] : []),
    ],
  },
]

export const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })

export function Footer() {
  return (
    <footer className="on-deep no-print bg-deep text-white">
      <div className="wrap grid gap-10 py-14 sm:grid-cols-3 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div className="sm:col-span-3 lg:col-span-1">
          <img src={asset(BRAND.assets.logoOnDark)} alt={BRAND.name} width={169} height={40} className="h-10 w-auto" />
          <p className="mt-4 max-w-xs text-on-deep">{BRAND.tagline}</p>
          {FEATURES.newsletter && (
            <p className="mt-4">
              <a href={BUSINESS.newsletterUrl} target="_blank" rel="noopener noreferrer" className="link">
                Get an email when a rule changes
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </p>
          )}
        </div>
        {COLUMNS.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2 className="text-base tracking-normal">{column.title}</h2>
            <ul className="mt-2">
              {column.links.map(([to, label]) => (
                <li key={to}>
                  <Link to={to} className="inline-block py-1.5 text-on-deep hover:text-white hover:underline">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-[#24547d]">
        <div className="wrap py-6 text-sm text-on-deep">
          <p className="max-w-4xl">{DISCLAIMER}</p>
          <p className="mt-2">Tax rules last checked on {formatDate(LAST_VERIFIED)}.</p>
        </div>
      </div>
    </footer>
  )
}

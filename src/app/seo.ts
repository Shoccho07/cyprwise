import { BRAND } from '../config/brand'
import { FEATURES, HAS_TERMS } from '../config/business'
import { EXAMPLES, findExample } from '../data/examples'
import { findGuide, GUIDES } from '../data/guides'

export interface PageMeta {
  title: string
  description: string
  canonical: string
  noindex: boolean
  structuredData: object[]
}

const TOOLS = {
  '/salary-or-dividend': {
    title: 'Salary or dividend in Cyprus: calculator for company owners',
    description:
      'You own a Cyprus company. Compare paying yourself a salary, a dividend or both, after corporate tax, Social Insurance, GESY and income tax.',
  },
  '/salary-optimizer': {
    title: 'Cyprus salary calculator 2026 and 2027',
    description:
      'Work out your net salary in Cyprus with income tax, Social Insurance and GESY, and check the 50%, 25% and 20% exemptions for new arrivals.',
  },
  '/non-dom-founder': {
    title: 'Cyprus non-dom and company tax simulator',
    description:
      'See what is left of your company profit after 15% corporate tax, dividends, GESY and the Special Defence Contribution, as a non-dom or domiciled resident.',
  },
  '/residency-counter': {
    title: 'Cyprus tax residency day counter',
    description:
      'Count your days in Cyprus with the official rules and check the 183-day and 60-day tax residency tests for 2026 and 2027.',
  },
  '/cost-of-living': {
    title: 'Cyprus cost of living by city',
    description:
      'Compare rent and monthly costs in Limassol, Nicosia, Larnaca and Paphos, and see what is left of your salary.',
  },
  '/relocation-checklist': {
    title: 'Moving to Cyprus checklist',
    description:
      'A relocation checklist for Cyprus that fits your nationality, work and family, from residence papers to your first tax return.',
  },
} as const

const PAGES: Record<string, { title: string; description: string }> = {
  '/': { title: 'Cyprus tax calculators for founders, employees and new residents', description: BRAND.description },
  ...TOOLS,
  '/examples': {
    title: 'Cyprus tax examples: salaries and company profits',
    description: 'Worked examples under the 2027 rules, from a €30,000 salary to €500,000 of company profit.',
  },
  ...(FEATURES.plan
    ? {
        '/plan': {
          title: 'Your personal Cyprus relocation plan',
          description: 'Your scenarios, the steps worth most, your dates, your papers and the questions to ask an adviser, in one plan.',
        },
        '/checkout': { title: 'Buy the relocation plan', description: 'Pay once for your Cyprus relocation plan, or open a plan you already bought.' },
      }
    : {}),
  ...(FEATURES.adviserRequests
    ? {
        '/adviser': {
          title: 'Ask a licensed adviser in Cyprus',
          description: 'Send one question about tax, residency or your company to the licensed Cyprus advisers you choose.',
        },
        '/request-sent': { title: 'Your request is in', description: 'What happens after you ask an adviser through Cyprwise.' },
      }
    : {}),
  ...(FEATURES.forAdvisers
    ? {
        '/for-advisers': {
          title: 'For tax and relocation advisers',
          description: 'Receive requests from people who worked out their Cyprus numbers first and chose your firm.',
        },
      }
    : {}),
  ...(HAS_TERMS ? { '/terms': { title: 'Terms', description: 'Who runs Cyprwise, and the terms for the tools, adviser requests and the relocation plan.' } } : {}),
  '/guides': {
    title: 'Cyprus tax guides',
    description: 'Short, sourced guides to Cyprus income tax, non-dom status, tax residency, exemptions, corporate tax and moving.',
  },
  '/about': {
    title: 'About Cyprwise',
    description: 'What Cyprwise does, what it leaves out, and how it stays free and independent.',
  },
  '/methodology': {
    title: 'Tax rules, sources and method',
    description: 'Every tax rule used by Cyprwise, with its rate, conditions, status, sources and the date we last checked it.',
  },
  '/privacy': {
    title: 'Privacy',
    description: 'Your calculations stay in your browser. Read what Cyprwise saves, where it is kept and how to erase it.',
  },
}

export const ALL_PATHS: readonly string[] = [
  ...Object.keys(PAGES),
  ...GUIDES.map((guide) => `/guides/${guide.slug}`),
  ...EXAMPLES.map((example) => `/examples/${example.slug}`),
]
/** Useful to visitors, but not as a search result. */
const HIDDEN_FROM_SEARCH: readonly string[] = ['/checkout', '/request-sent']
export const SEARCH_PATHS: readonly string[] = ALL_PATHS.filter((path) => !HIDDEN_FROM_SEARCH.includes(path))

const url = (path: string) => `${BRAND.siteUrl}${path === '/' ? '/' : path}`

function breadcrumbs(items: [string, string][]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, path], index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name,
      item: url(path),
    })),
  }
}

export function getPageMeta(rawPath: string): PageMeta {
  const path = rawPath.length > 1 ? rawPath.replace(/\/+$/, '') : rawPath
  const guide = path.startsWith('/guides/') ? findGuide(path.slice('/guides/'.length)) : undefined
  const example = path.startsWith('/examples/') ? findExample(path.slice('/examples/'.length)) : undefined
  const page = guide ?? example ?? PAGES[path]
  if (!page) {
    return {
      title: `Page not found | ${BRAND.name}`,
      description: 'This page does not exist.',
      canonical: url('/'),
      noindex: true,
      structuredData: [],
    }
  }

  const structuredData: object[] = []
  if (path === '/') {
    structuredData.push({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: BRAND.name,
      url: url('/'),
      description: BRAND.description,
      inLanguage: 'en',
    })
  }
  if (path in TOOLS) {
    structuredData.push(
      {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: page.title,
        url: url(path),
        description: page.description,
        applicationCategory: 'FinanceApplication',
        operatingSystem: 'Any',
        browserRequirements: 'Requires JavaScript',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
      },
      breadcrumbs([[BRAND.name, '/'], [page.title, path]]),
    )
  }
  if (guide) {
    structuredData.push(
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: guide.title,
        description: guide.description,
        inLanguage: 'en',
        dateModified: '2026-12-31',
        mainEntityOfPage: url(path),
        image: url(`/${BRAND.assets.social}`),
        author: { '@type': 'Organization', name: BRAND.name, url: url('/') },
        publisher: { '@type': 'Organization', name: BRAND.name, url: url('/') },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: guide.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: { '@type': 'Answer', text: faq.answer },
        })),
      },
      breadcrumbs([[BRAND.name, '/'], ['Tax guides', '/guides'], [guide.title, path]]),
    )
  }

  if (example) structuredData.push(breadcrumbs([[BRAND.name, '/'], ['Worked examples', '/examples'], [example.title, path]]))

  return {
    title: page.title.includes(BRAND.name) ? page.title : `${page.title} | ${BRAND.name}`,
    description: page.description,
    canonical: url(path),
    noindex: HIDDEN_FROM_SEARCH.includes(path),
    structuredData,
  }
}

/** Keeps the document head right when people move between pages without a reload. */
export function applyPageMeta(path: string): void {
  const meta = getPageMeta(path)
  document.title = meta.title
  const set = (selector: string, attribute: string, value: string) =>
    document.head.querySelector(selector)?.setAttribute(attribute, value)
  set('meta[name="description"]', 'content', meta.description)
  set('meta[name="robots"]', 'content', meta.noindex ? 'noindex' : 'index, follow')
  set('link[rel="canonical"]', 'href', meta.canonical)
  set('meta[property="og:title"]', 'content', meta.title)
  set('meta[property="og:description"]', 'content', meta.description)
  set('meta[property="og:url"]', 'content', meta.canonical)
  document.head.querySelectorAll('script[type="application/ld+json"]').forEach((node) => node.remove())
  for (const data of meta.structuredData) {
    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.textContent = JSON.stringify(data)
    document.head.append(script)
  }
}

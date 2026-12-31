import { lazy, type ComponentType } from 'react'

type PageModule = { default: ComponentType }

interface PageRoute {
  path: string
  load: () => Promise<PageModule>
}

export const ROUTES: readonly PageRoute[] = [
  { path: '/', load: () => import('../features/home/HomePage') },
  { path: '/salary-optimizer', load: () => import('../features/salary/SalaryPage') },
  { path: '/non-dom-founder', load: () => import('../features/founder/FounderPage') },
  { path: '/salary-or-dividend', load: () => import('../features/mix/MixPage') },
  { path: '/residency-counter', load: () => import('../features/residency/ResidencyPage') },
  { path: '/cost-of-living', load: () => import('../features/relocation/CostPage') },
  { path: '/relocation-checklist', load: () => import('../features/checklist/ChecklistPage') },
  { path: '/guides', load: () => import('../features/content/GuidesPage') },
  { path: '/guides/:slug', load: () => import('../features/content/GuidePage') },
  { path: '/examples', load: () => import('../features/examples/ExamplesPage') },
  { path: '/examples/:slug', load: () => import('../features/examples/ExamplePage') },
  { path: '/plan', load: () => import('../features/plan/PlanPage') },
  { path: '/checkout', load: () => import('../features/checkout/CheckoutPage') },
  { path: '/adviser', load: () => import('../features/adviser/AdviserPage') },
  { path: '/request-sent', load: () => import('../features/adviser/SentPage') },
  { path: '/for-advisers', load: () => import('../features/adviser/ForAdvisersPage') },
  { path: '/terms', load: () => import('../features/content/TermsPage') },
  { path: '/methodology', load: () => import('../features/content/MethodologyPage') },
  { path: '/about', load: () => import('../features/content/AboutPage') },
  { path: '/privacy', load: () => import('../features/content/PrivacyPage') },
  { path: '*', load: () => import('../features/content/NotFoundPage') },
]

const loaded = new Map<string, ComponentType>()
const lazyPages = new Map(ROUTES.map((route) => [route.path, lazy(route.load)]))

/** Pages that are already loaded render at once. The rest load when they are first opened. */
export function pageFor(path: string): ComponentType {
  return loaded.get(path) ?? (lazyPages.get(path) as ComponentType)
}

function matchRoute(pathname: string): PageRoute {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  return (
    ROUTES.find((route) => route.path === path) ??
    ROUTES.find((route) => route.path.endsWith('/:slug') && path.startsWith(route.path.slice(0, -5)) && !path.slice(route.path.length - 5).includes('/')) ??
    (ROUTES[ROUTES.length - 1] as PageRoute)
  )
}

/** Loads the page for an address before the first render, so pre-built HTML never flickers. */
export async function preloadPage(pathname: string): Promise<void> {
  const route = matchRoute(pathname)
  loaded.set(route.path, (await route.load()).default)
}

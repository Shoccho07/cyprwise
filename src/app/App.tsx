import { Suspense, useEffect, useRef, type MouseEvent } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import { Footer } from '../components/layout/Footer'
import { Header } from '../components/navigation/Header'
import { IS_DEMO, IS_PREVIEW_FILE, OPEN_PAGES } from '../config/business'
import { ErrorBoundary } from './ErrorBoundary'
import { pageFor, ROUTES } from './routes'
import { applyPageMeta } from './seo'

function DemoBanner() {
  if (!IS_DEMO) return null
  return (
    <aside aria-label="Preview notice" className="no-print bg-[#fdf3e3] px-5 py-2 text-center text-sm font-medium text-[#8a3f06]">
      Preview with sample advisers. Nothing is sent or charged.
    </aside>
  )
}

export function App() {
  const { pathname } = useLocation()
  const firstRender = useRef(true)

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    applyPageMeta(pathname)
    window.scrollTo(0, 0)
    document.getElementById('main')?.focus({ preventScroll: true })
  }, [pathname])

  /**
   * A security policy belongs to the page that was loaded. The two pages that may send something
   * have a looser one, so links to and from them always load a fresh page.
   */
  const keepPoliciesApart = (event: MouseEvent) => {
    const link = (event.target as Element).closest('a')
    if (!link || link.origin !== window.location.origin || link.pathname === pathname) return
    if (!IS_PREVIEW_FILE && OPEN_PAGES.includes(link.pathname) !== OPEN_PAGES.includes(pathname)) event.stopPropagation()
  }

  return (
    <div onClickCapture={keepPoliciesApart}>
      <DemoBanner />
      <a
        href="#main"
        className="btn btn-primary no-print sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-5 focus:py-2.5"
      >
        Skip to content
      </a>
      <Header />
      <main id="main" tabIndex={-1} className="min-h-[70vh] outline-none">
        <ErrorBoundary key={pathname}>
          <Suspense
            fallback={
              <p role="status" className="wrap py-24 text-muted">
                Loading…
              </p>
            }
          >
            <Routes>
              {ROUTES.map(({ path }) => {
                const Page = pageFor(path)
                return <Route key={path} path={path} element={<Page />} />
              })}
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </main>
      <Footer />
    </div>
  )
}

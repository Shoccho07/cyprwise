import { Menu, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { asset, BRAND } from '../../config/brand'
import { FEATURES } from '../../config/business'

export const NAV_ITEMS = [
  { to: '/non-dom-founder', label: 'Company & Non-Dom' },
  { to: '/salary-or-dividend', label: 'Salary or Dividend' },
  { to: '/salary-optimizer', label: 'Net Salary' },
  { to: '/residency-counter', label: 'Tax Residency' },
  { to: '/cost-of-living', label: 'Cost of Living' },
  { to: '/relocation-checklist', label: 'Checklist' },
  { to: '/guides', label: 'Guides' },
] as const

export function Header() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const button = useRef<HTMLButtonElement>(null)

  useEffect(() => setOpen(false), [pathname])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      button.current?.focus()
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open])

  return (
    <header className="no-print sticky top-0 z-40 border-b border-line bg-white">
      <div className="wrap flex h-18 items-center justify-between gap-6">
        <Link to="/" className="shrink-0" onClick={() => setOpen(false)}>
          <img src={asset(BRAND.assets.logo)} alt={`${BRAND.name} home`} width={152} height={36} className="h-9 w-auto" />
        </Link>
        <nav aria-label="Main" className="hidden nav:block">
          <ul className="flex items-center gap-0.5">
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  
                  className={({ isActive }) =>
                    `block rounded-control px-2.5 py-2 text-[0.9rem] font-medium whitespace-nowrap ${
                      isActive ? 'bg-mist font-semibold text-navy' : 'text-ink hover:bg-mist'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
            {FEATURES.adviserRequests && (
              <li className="ml-2">
                <Link to="/adviser" className="btn btn-primary text-[0.9rem]">
                  Ask an adviser
                </Link>
              </li>
            )}
          </ul>
        </nav>
        <button
          ref={button}
          type="button"
          className="-mr-2 inline-flex min-h-11 items-center gap-2 rounded-control px-2 font-semibold nav:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X aria-hidden /> : <Menu aria-hidden />}
          {open ? 'Close' : 'Menu'}
        </button>
      </div>
      {open && (
        <nav
          id="mobile-menu"
          aria-label="Main"
          className="absolute inset-x-0 top-full h-[calc(100dvh-4.5rem)] overflow-y-auto border-t border-line bg-white nav:hidden"
        >
          <ul className="wrap py-3">
            {NAV_ITEMS.map((item) => (
              <li key={item.to} className="border-b border-line last:border-0">
                <NavLink
                  to={item.to}
                  
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    `flex min-h-14 items-center text-lg ${isActive ? 'font-bold text-navy' : 'font-medium'}`
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
            {FEATURES.adviserRequests && (
              <li className="py-5">
                <Link to="/adviser" className="btn btn-primary w-full" onClick={() => setOpen(false)}>
                  Ask an adviser
                </Link>
              </li>
            )}
          </ul>
        </nav>
      )}
    </header>
  )
}

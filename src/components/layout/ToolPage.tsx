import { RotateCcw } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { PRIVACY_CLAIM } from '../../config/brand'

interface Props {
  title: string
  lede: string
  form: ReactNode
  result: ReactNode
  /** The figure kept in view at the bottom of small screens. */
  mobileResult: { label: string; value: string } | null
  onReset: () => void
  children?: ReactNode
}

/** Shared layout for all five tools: questions on the left, answer on the right. */
export function ToolPage({ title, lede, form, result, mobileResult, onReset, children }: Props) {
  const [resets, setResets] = useState(0)
  return (
    <div className="wrap py-10 sm:py-14">
      <header className="max-w-3xl">
        <h1 className="text-4xl sm:text-5xl">{title}</h1>
        <p className="mt-4 text-lg text-muted">{lede}</p>
      </header>
      <div className="mt-9 grid items-start gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-8">
        <div className="space-y-5">
          <form key={resets} className="space-y-5" onSubmit={(event) => event.preventDefault()} noValidate>
            {form}
          </form>
          <div className="flex flex-wrap items-center justify-between gap-4 px-1">
            <p className="max-w-md text-sm text-muted">{PRIVACY_CLAIM}</p>
            <button
              type="button"
              className="btn btn-quiet"
              onClick={() => {
                onReset()
                setResets((count) => count + 1)
              }}
            >
              <RotateCcw size={16} aria-hidden />
              Start over
            </button>
          </div>
        </div>
        <div className="lg:sticky lg:top-24">{result}</div>
      </div>
      {children && <div className="mt-16 space-y-16">{children}</div>}
      {mobileResult && <MobileResultBar {...mobileResult} />}
    </div>
  )
}

function MobileResultBar({ label, value }: { label: string; value: string }) {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const target = document.getElementById('result')
    if (!target) return
    // Only useful while the answer is still further down the page.
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(Boolean(entry && !entry.isIntersecting && entry.boundingClientRect.top > 0))
    })
    observer.observe(target)
    return () => observer.disconnect()
  }, [])
  if (!visible) return null
  return (
    <div className="on-deep no-print fixed inset-x-0 bottom-0 z-30 border-t border-[#24547d] bg-deep pb-[env(safe-area-inset-bottom)] text-white lg:hidden">
      <a href="#result" className="wrap flex min-h-16 items-center justify-between gap-4 py-2.5">
        <span>
          <span className="block text-sm text-on-deep">{label}</span>
          <span className="num block text-xl leading-tight font-bold">{value}</span>
        </span>
        <span className="font-semibold underline underline-offset-4">See details</span>
      </a>
    </div>
  )
}

/** A titled block under a tool. */
export function Block({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-2xl sm:text-[1.75rem]">{title}</h2>
      {intro && <p className="mt-2 max-w-2xl text-muted">{intro}</p>}
      <div className="mt-6">{children}</div>
    </section>
  )
}

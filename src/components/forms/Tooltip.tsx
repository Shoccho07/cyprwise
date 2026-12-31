import { CircleHelp } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

/** Help text that opens on click or tap, so it also works on phones and with a keyboard. */
export function Tooltip({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const box = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false)
    const onPointer = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [open])

  return (
    <span ref={box} className="relative inline-flex">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex size-7 items-center justify-center rounded-full text-muted hover:text-navy"
      >
        <CircleHelp size={17} aria-hidden />
      </button>
      <span
        id={id}
        role="status"
        className={
          open
            ? 'absolute top-8 -left-24 z-20 block w-64 rounded-control bg-ink p-3.5 text-sm leading-relaxed font-normal text-white shadow-float'
            : 'hidden'
        }
      >
        {open && children}
      </span>
    </span>
  )
}

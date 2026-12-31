import { Printer } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { asset, BRAND, DISCLAIMER } from '../../config/brand'
import { getSource, type SourceId } from '../../data/sources'

export interface ReportRow {
  label: string
  value: string
  strong?: boolean
}

export interface ReportSection {
  title: string
  rows?: ReportRow[]
  notes?: string[]
}

interface Props {
  title: string
  subtitle: string
  sections: ReportSection[]
  sources: readonly SourceId[]
  chart?: ReactNode
}

/** A separate document that replaces the page when it is printed or saved as a PDF. */
export function Report({ title, subtitle, sections, sources, chart }: Props) {
  const [target, setTarget] = useState<HTMLElement | null>(null)
  const [printedOn, setPrintedOn] = useState('')

  useEffect(() => {
    const stamp = () =>
      setPrintedOn(new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }))
    stamp()
    setTarget(document.getElementById('report'))
    document.body.classList.add('has-report')
    window.addEventListener('beforeprint', stamp)
    return () => {
      document.body.classList.remove('has-report')
      window.removeEventListener('beforeprint', stamp)
    }
  }, [])

  if (!target) return null
  return createPortal(
    <article>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <img src={asset(BRAND.assets.logo)} alt={BRAND.name} style={{ height: '11mm' }} />
        <span>{printedOn}</span>
      </header>
      <h1 style={{ fontSize: '21pt', margin: '9mm 0 1.5mm' }}>{title}</h1>
      <p style={{ color: '#475569' }}>{subtitle}</p>
      {chart && <div style={{ marginTop: '6mm' }}>{chart}</div>}
      {sections.map((section) => (
        <section key={section.title}>
          <h2>{section.title}</h2>
          {section.rows && (
            <table>
              <tbody>
                {section.rows.map((row) => (
                  <tr key={row.label} className={row.strong ? 'strong' : undefined}>
                    <th scope="row">{row.label}</th>
                    <td>{row.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {section.notes?.map((note) => (
            <p key={note} style={{ marginTop: '1.5mm' }}>
              {note}
            </p>
          ))}
        </section>
      ))}
      {sources.length > 0 && (
        <section>
          <h2>Sources</h2>
          <ul style={{ fontSize: '9pt' }}>
            {sources.map((id) => {
              const source = getSource(id)
              return (
                <li key={id} style={{ marginBottom: '1mm', breakInside: 'avoid' }}>
                  {source.title}. {source.publisher}.
                </li>
              )
            })}
          </ul>
          <p style={{ fontSize: '9pt', marginTop: '1.5mm' }}>Links to every source: {BRAND.siteUrl.replace('https://', '')}/methodology</p>
        </section>
      )}
      <p style={{ marginTop: '7mm', paddingTop: '3mm', borderTop: '0.25mm solid #cbd5e1', fontSize: '9pt', breakInside: 'avoid' }}>
        {DISCLAIMER}
      </p>
    </article>,
    target,
  )
}

export function PrintButton({ label = 'Download / Print My Financial Summary', onDeep = false }: { label?: string; onDeep?: boolean }) {
  // Embedded previews cannot open the print window.
  if (import.meta.env.VITE_ROUTER === 'memory') {
    return <p className={`text-sm ${onDeep ? 'text-on-deep' : 'text-muted'}`}>Printing and saving as PDF work on the published site.</p>
  }
  return (
    <div>
      <button type="button" className={`btn w-full ${onDeep ? 'btn-light' : 'btn-primary'}`} onClick={() => window.print()}>
        <Printer size={18} aria-hidden />
        {label}
      </button>
      <p className={`mt-2 text-sm ${onDeep ? 'text-on-deep' : 'text-muted'}`}>
        Opens your browser’s print window. Choose “Save as PDF” there to keep a copy.
      </p>
    </div>
  )
}

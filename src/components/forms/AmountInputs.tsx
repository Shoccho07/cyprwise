import { useEffect, useRef, useState } from 'react'
import { formatNumber, parseAmount } from '../../utils/money'
import { FieldShell, useFieldIds, type FieldProps } from './Field'

interface AmountProps extends Omit<FieldProps, 'error'> {
  /** null means empty. An entry that is not valid is reported as empty and explained under the field. */
  value: number | null
  onChange: (value: number | null) => void
  min?: number
  max?: number
  required?: boolean
}

interface BaseProps extends AmountProps {
  prefix?: string
  suffix?: string
  whole?: boolean
  example: string
}

function AmountInput({
  value,
  onChange,
  min = 0,
  max = 100_000_000,
  required = false,
  prefix,
  suffix,
  whole = false,
  example,
  label,
  hint,
  why,
}: BaseProps) {
  // The text being typed. null shows the formatted value instead.
  const [draft, setDraft] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const focused = useRef(false)
  const { id, describedBy } = useFieldIds(hint, error)
  const unit = (n: number) => `${prefix ?? ''}${formatNumber(n)}${suffix ?? ''}`

  useEffect(() => {
    if (focused.current || value === null) return
    setDraft(null)
    setError(null)
  }, [value])

  const problem = (parsed: number | null): string | null => {
    if (parsed === null) return required ? `Enter an amount, such as ${example}.` : null
    if (Number.isNaN(parsed)) return `Use numbers only, such as ${example}.`
    if (parsed < min) return `Enter ${unit(min)} or more.`
    if (parsed > max) return `Enter ${unit(max)} or less.`
    if (whole && !Number.isInteger(parsed)) return 'Enter a whole number.'
    return null
  }

  return (
    <FieldShell id={id} label={label} hint={hint} why={why} error={error}>
      <div className="relative">
        {prefix && (
          <span aria-hidden className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-muted">
            {prefix}
          </span>
        )}
        <input
          id={id}
          className={`control num ${prefix ? 'pl-8' : ''} ${suffix ? 'pr-9' : ''}`}
          inputMode={whole ? 'numeric' : 'decimal'}
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          placeholder={required ? undefined : '0'}
          value={draft ?? (value === null ? '' : formatNumber(value))}
          onFocus={() => {
            focused.current = true
          }}
          onChange={(event) => {
            const text = event.target.value
            const parsed = parseAmount(text)
            const issue = problem(parsed)
            setDraft(text)
            if (error && !issue) setError(null)
            onChange(issue ? null : parsed)
          }}
          onBlur={() => {
            focused.current = false
            if (draft === null) return
            const issue = problem(parseAmount(draft))
            setError(issue)
            if (!issue) setDraft(null)
          }}
        />
        {suffix && (
          <span aria-hidden className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-muted">
            {suffix}
          </span>
        )}
      </div>
    </FieldShell>
  )
}

export const CurrencyInput = (props: AmountProps) => <AmountInput {...props} prefix="€" example="45,000" />

export const NumberInput = (props: AmountProps) => <AmountInput {...props} whole example="2" />

/** Shows percent, stores percent (15 means 15%). */
export const PercentageInput = (props: AmountProps) => <AmountInput max={100} {...props} suffix="%" example="15" />

interface RangeProps {
  label: string
  value: number
  min: number
  max: number
  step: number
  valueText: string
  onChange: (value: number) => void
}

/** A shortcut next to a typed field. The field always accepts exact values. */
export function RangeSlider({ label, value, min, max, step, valueText, onChange }: RangeProps) {
  const shown = Math.min(max, Math.max(min, value))
  return (
    <input
      type="range"
      className="range"
      aria-label={label}
      aria-valuetext={valueText}
      min={min}
      max={max}
      step={step}
      value={shown}
      style={{ '--fill': `${((shown - min) / (max - min)) * 100}%` } as React.CSSProperties}
      onChange={(event) => onChange(Number(event.target.value))}
    />
  )
}

import { ChevronDown } from 'lucide-react'
import { useId } from 'react'
import { FieldError, FieldShell, useFieldIds, type FieldProps } from './Field'
import { Tooltip } from './Tooltip'

export interface Option<T extends string | number> {
  value: T
  label: string
}

interface SelectProps<T extends string> extends FieldProps {
  value: T | null
  options: readonly Option<T>[]
  onChange: (value: T) => void
}

export function SelectInput<T extends string>({ value, options, onChange, ...field }: SelectProps<T>) {
  const { id, describedBy } = useFieldIds(field.hint, field.error)
  return (
    <FieldShell id={id} {...field}>
      <div className="relative">
        <select
          id={id}
          className="control appearance-none pr-10"
          aria-describedby={describedBy}
          value={value ?? ''}
          onChange={(event) => onChange(event.target.value as T)}
        >
          {value === null && (
            <option value="" disabled>
              Choose an answer
            </option>
          )}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          size={18}
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-muted"
        />
      </div>
    </FieldShell>
  )
}

interface ChoiceProps<T extends string | number> extends FieldProps {
  value: T | null
  options: readonly Option<T>[]
  onChange: (value: T) => void
}

/** A question with a few short answers, shown as buttons. Works as a normal radio group. */
export function EligibilityQuestion<T extends string | number>({
  label,
  hint,
  why,
  error,
  value,
  options,
  onChange,
}: ChoiceProps<T>) {
  const id = useId()
  return (
    <fieldset aria-describedby={hint ? `${id}-hint` : undefined}>
      <legend className="mb-1.5 font-semibold">
        <span className="align-middle">{label}</span>
        {why && (
          <span className="ml-1 align-middle">
            <Tooltip label={`Why we ask: ${label}`}>{why}</Tooltip>
          </span>
        )}
      </legend>
      {hint && (
        <p id={`${id}-hint`} className="mb-2 text-sm text-muted">
          {hint}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const checked = option.value === value
          return (
            <label
              key={option.value}
              className={`relative flex min-h-11 items-center rounded-control border px-4 py-2 text-[0.95rem] leading-snug has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-copper ${
                checked ? 'border-navy bg-navy font-semibold text-white' : 'border-control bg-white hover:bg-mist'
              }`}
            >
              <input
                type="radio"
                name={id}
                className="absolute inset-0 cursor-pointer opacity-0"
                checked={checked}
                onChange={() => onChange(option.value)}
              />
              {option.label}
            </label>
          )
        })}
      </div>
      <FieldError id={id} error={error} />
    </fieldset>
  )
}

interface DateProps extends FieldProps {
  value: string | null
  onChange: (value: string | null) => void
  min?: string
  max?: string
  disabled?: boolean
}

export function DateInput({ value, onChange, min, max, disabled, ...field }: DateProps) {
  const { id, describedBy } = useFieldIds(field.hint, field.error)
  return (
    <FieldShell id={id} {...field}>
      <input
        id={id}
        type="date"
        className="control num disabled:bg-canvas disabled:text-muted"
        aria-invalid={field.error ? true : undefined}
        aria-describedby={describedBy}
        value={value ?? ''}
        min={min}
        max={max}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value || null)}
      />
    </FieldShell>
  )
}

interface ToggleProps {
  label: string
  hint?: string
  checked: boolean
  onChange: (checked: boolean) => void
}

export function ToggleInput({ label, hint, checked, onChange }: ToggleProps) {
  const id = useId()
  return (
    <div className="flex items-start gap-3">
      <button
        type="button"
        role="switch"
        id={id}
        aria-checked={checked}
        aria-labelledby={`${id}-label`}
        aria-describedby={hint ? `${id}-hint` : undefined}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-7 w-12 shrink-0 rounded-full border-2 ${
          checked ? 'border-navy bg-navy' : 'border-control bg-white'
        }`}
      >
        <span
          className={`absolute top-1/2 size-4.5 -translate-y-1/2 rounded-full transition-[left] duration-150 ${
            checked ? 'left-6 bg-white' : 'left-0.5 bg-control'
          }`}
        />
      </button>
      <div>
        <label id={`${id}-label`} htmlFor={id} className="font-semibold">
          {label}
        </label>
        {hint && (
          <p id={`${id}-hint`} className="text-sm text-muted">
            {hint}
          </p>
        )}
      </div>
    </div>
  )
}

import { useId, type ReactNode } from 'react'
import { Tooltip } from './Tooltip'

export interface FieldProps {
  label: string
  /** Short help shown under the label. */
  hint?: string | undefined
  /** Explains why we ask, behind a help button. */
  why?: string | undefined
  error?: string | null | undefined
}

export function useFieldIds(hint?: string, error?: string | null) {
  const id = useId()
  const describedBy = [hint ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ')
  return { id, describedBy: describedBy || undefined }
}

export function FieldShell({
  id,
  label,
  hint,
  why,
  error,
  children,
}: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center gap-1">
        <label htmlFor={id} className="font-semibold">
          {label}
        </label>
        {why && <Tooltip label={`Why we ask: ${label}`}>{why}</Tooltip>}
      </div>
      {hint && (
        <p id={`${id}-hint`} className="mb-2 text-sm text-muted">
          {hint}
        </p>
      )}
      {children}
      <FieldError id={id} error={error} />
    </div>
  )
}

export function FieldError({ id, error }: { id: string; error?: string | null | undefined }) {
  return error ? (
    <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm font-medium text-danger">
      {error}
    </p>
  ) : null
}

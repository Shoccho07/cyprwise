import { TAX_YEARS, type TaxYear } from '../../data/taxParameters'
import { mergeStored } from '../../utils/storage'
import { validateStay, type ResidencyAnswers, type Stay } from './engine'

export interface ResidencyForm extends ResidencyAnswers {
  year: TaxYear
  stays: Stay[]
}

export const RESIDENCY_KEY = 'residency'

export const RESIDENCY_DEFAULTS: ResidencyForm = {
  year: 2027,
  stays: [],
  otherCountryDays: null,
  cyprusTie: null,
  tieEnded: null,
  home: null,
}

export function restoreResidency(stored: unknown): ResidencyForm {
  const { stays: _none, ...simple } = RESIDENCY_DEFAULTS
  const form = mergeStored(simple, stored)
  const saved = (stored as { stays?: unknown } | null)?.stays
  const stays = Array.isArray(saved)
    ? saved.filter(
        (entry): entry is Stay =>
          typeof entry?.id === 'string' &&
          typeof entry?.arrival === 'string' &&
          (entry.departure === null || typeof entry.departure === 'string') &&
          validateStay(entry) === null,
      )
    : []
  return { ...form, year: TAX_YEARS.includes(form.year) ? form.year : RESIDENCY_DEFAULTS.year, stays }
}

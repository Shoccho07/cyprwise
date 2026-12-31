import { TAX_YEARS, type TaxYear } from '../../data/taxParameters'
import { atLeastZero } from '../../utils/money'
import { mergeStored } from '../../utils/storage'
import type { FounderInput, ProfitPeriod } from './engine'

export interface FounderForm {
  year: TaxYear
  profit: number | null
  profitPeriod: ProfitPeriod
  payEverything: boolean
  dividends: number | null
  bankInterest: number | null
  bondInterest: number | null
  rent: number | null
  otherIncome: number | null
  resident: boolean
  origin: 'abroad' | 'cyprus' | null
  yearsResident: number | null
  growth: number | null
  compare: boolean
  altName: string
  altCorporate: number | null
  altDividend: number | null
  altSocial: number | null
}

export const FOUNDER_KEY = 'founder'

export const FOUNDER_DEFAULTS: FounderForm = {
  year: 2027,
  profit: 100_000,
  profitPeriod: 'from2026',
  payEverything: true,
  dividends: null,
  bankInterest: null,
  bondInterest: null,
  rent: null,
  otherIncome: null,
  resident: true,
  origin: 'abroad',
  yearsResident: 0,
  growth: 0,
  compare: false,
  altName: '',
  altCorporate: null,
  altDividend: null,
  altSocial: null,
}

export const restoreFounder = (stored: unknown): FounderForm => {
  const form = mergeStored(FOUNDER_DEFAULTS, stored)
  return {
    ...form,
    year: TAX_YEARS.includes(form.year) ? form.year : FOUNDER_DEFAULTS.year,
    profitPeriod: form.profitPeriod === 'before2026' ? 'before2026' : 'from2026',
    altName: form.altName.slice(0, 40),
  }
}

export const founderInput = (form: FounderForm): FounderInput => ({
  year: form.year,
  profit: atLeastZero(form.profit),
  profitPeriod: form.profitPeriod,
  dividends: form.payEverything ? null : atLeastZero(form.dividends),
  bankInterest: atLeastZero(form.bankInterest),
  bondInterest: atLeastZero(form.bondInterest),
  rent: atLeastZero(form.rent),
  otherIncome: atLeastZero(form.otherIncome),
})

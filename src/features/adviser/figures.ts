import { formatEuro } from '../../utils/money'
import { readStored } from '../../utils/storage'
import { assessDomicile, calculateFounder } from '../founder/engine'
import { FOUNDER_KEY, founderInput, restoreFounder } from '../founder/model'
import { countDays } from '../residency/engine'
import { RESIDENCY_KEY, restoreResidency } from '../residency/model'
import { evaluateSalary, restoreSalary, SALARY_KEY } from '../salary/model'

/** Short lines a visitor may add to a request. Read from this browser and never ticked for them. */
export function savedFigures(): string[] {
  const lines: string[] = []
  const salary = readStored(SALARY_KEY)
  const outcome = salary === undefined ? null : evaluateSalary(restoreSalary(salary))
  if (outcome) {
    lines.push(`Gross salary: ${formatEuro(outcome.shown.result.gross)} a year`)
    lines.push(`Estimated take-home pay ${outcome.input.year}: ${formatEuro(outcome.shown.result.netPerMonth)} a month`)
  }
  const founder = readStored(FOUNDER_KEY)
  if (founder !== undefined) {
    const form = restoreFounder(founder)
    if (form.profit) {
      const domicile = assessDomicile({ originCyprus: form.origin === null ? null : form.origin === 'cyprus', yearsResident: form.yearsResident })
      const result = calculateFounder(founderInput(form), domicile === 'nonDom' ? 'nonDom' : 'domiciled')
      lines.push(`Company profit: ${formatEuro(form.profit)} a year`)
      lines.push(`Estimated amount kept after tax ${form.year}: ${formatEuro(result.totalRetained)} (${domicile === 'nonDom' ? 'non-dom' : 'domiciled'})`)
    }
  }
  const residency = readStored(RESIDENCY_KEY)
  if (residency !== undefined) {
    const form = restoreResidency(residency)
    if (form.stays.length > 0) lines.push(`Days in Cyprus in ${form.year}: ${countDays(form.stays, form.year).total}`)
  }
  return lines
}

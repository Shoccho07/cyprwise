import { CalculationSummary } from '../../components/cards/CalculationSummary'
import { Legend, SplitBar, type Segment } from '../../components/charts/Charts'
import { NextSteps } from '../../components/feedback/NextSteps'
import { Notice, RulesUsed, uniqueSources } from '../../components/feedback/Feedback'
import { CurrencyInput, RangeSlider } from '../../components/forms/AmountInputs'
import { EligibilityQuestion } from '../../components/forms/ChoiceInputs'
import { FormSection } from '../../components/forms/FormSection'
import { PrintButton, Report } from '../../components/layout/Report'
import { Block, ToolPage } from '../../components/layout/ToolPage'
import { TAX_PARAMETERS, TAX_YEARS, type TaxYear } from '../../data/taxParameters'
import { useSaved } from '../../hooks/useSaved'
import { atLeastZero, formatEuro, formatMinus } from '../../utils/money'
import { mergeStored } from '../../utils/storage'
import type { Domicile } from '../founder/engine'
import { calculateMix, maxSalary, type MixInput, type MixResult } from './engine'

interface MixForm {
  year: TaxYear
  profit: number | null
  salary: number | null
  domicile: Domicile
}

const DEFAULTS: MixForm = { year: 2027, profit: 150_000, salary: 24_000, domicile: 'nonDom' }

const restore = (stored: unknown): MixForm => {
  const form = mergeStored(DEFAULTS, stored)
  return {
    ...form,
    year: TAX_YEARS.includes(form.year) ? form.year : DEFAULTS.year,
    domicile: form.domicile === 'domiciled' ? 'domiciled' : 'nonDom',
  }
}

const RULES = ['employer-costs', 'si-rate', 'gesy', 'pit-bands', 'corporate-tax', 'sdc-dividends']

export function mixSegments(result: MixResult): Segment[] {
  return [
    { label: 'Net salary', value: result.netSalary, color: 'var(--chart-net)' },
    { label: 'Net dividend', value: result.netDividend, color: 'var(--chart-si)' },
    { label: 'Taxes and contributions', value: result.totalTax, color: 'var(--chart-tax)' },
  ]
}

export function mixLevels(input: MixInput): number[] {
  const top = maxSalary(input.profit, input.year)
  const ceiling = TAX_PARAMETERS[input.year].socialInsurance.annualCeiling
  return [0, 12_000, 24_000, 48_000, ceiling].filter((level) => level <= top)
}

export default function MixPage() {
  const [form, update, reset] = useSaved<MixForm>('mix', DEFAULTS, restore)
  const input: MixInput = { year: form.year, profit: atLeastZero(form.profit), domicile: form.domicile }
  const top = maxSalary(input.profit, input.year)
  const result = calculateMix(input, atLeastZero(form.salary))
  const none = calculateMix(input, 0)
  const difference = none.total - result.total
  const limited = atLeastZero(form.salary) > top
  const ready = input.profit > 0

  return (
    <ToolPage
      title="Salary or dividend?"
      lede="You own the company, so you decide how it pays you. See what each mix leaves you, after both company and personal taxes."
      onReset={reset}
      mobileResult={ready ? { label: 'You keep a year', value: formatEuro(result.total) } : null}
      form={
        <>
          <FormSection title="Your company">
            <EligibilityQuestion
              label="Tax year"
              value={form.year}
              options={[
                { value: 2026, label: '2026' },
                { value: 2027, label: '2027' },
              ]}
              onChange={(year) => update({ year })}
            />
            <div>
              <CurrencyInput
                label="Yearly profit before paying yourself"
                hint="After all other costs, and before tax."
                value={form.profit}
                onChange={(profit) => update({ profit })}
                max={100_000_000}
              />
              <RangeSlider
                label="Yearly profit before paying yourself, slider"
                value={form.profit ?? 0}
                min={0}
                max={500_000}
                step={5_000}
                valueText={formatEuro(form.profit ?? 0)}
                onChange={(profit) => update({ profit })}
              />
            </div>
            <EligibilityQuestion
              label="Your domicile"
              why="Domiciled residents pay the 5% Special Defence Contribution on dividends. Non-domiciled residents do not."
              value={form.domicile}
              options={[
                { value: 'nonDom', label: 'Non-dom' },
                { value: 'domiciled', label: 'Domiciled' },
              ]}
              onChange={(domicile) => update({ domicile })}
            />
          </FormSection>
          <FormSection title="Your salary" description="Whatever is left after your salary is taxed in the company and paid to you as a dividend.">
            <div>
              <CurrencyInput label="Gross salary a year" value={form.salary} onChange={(salary) => update({ salary })} max={100_000_000} />
              <RangeSlider
                label="Gross salary a year, slider"
                value={Math.min(form.salary ?? 0, Math.max(top, 1_000))}
                min={0}
                max={Math.max(Math.floor(top / 1_000) * 1_000, 1_000)}
                step={1_000}
                valueText={formatEuro(form.salary ?? 0)}
                onChange={(salary) => update({ salary })}
              />
            </div>
            {limited && ready && (
              <Notice tone="warning">
                <p>
                  The profit covers a salary of {formatEuro(top)} at most, because the company also pays contributions. We use that amount.
                </p>
              </Notice>
            )}
          </FormSection>
        </>
      }
      result={
        <CalculationSummary
          title={`You keep a year, ${form.year}`}
          headline={ready ? formatEuro(result.total) : null}
          emptyMessage="Enter a profit to see your result."
          caption={
            result.salary > 0 ? (
              <p>
                {difference >= 0
                  ? `${formatEuro(difference)} a year less than dividends alone, in exchange for ${formatEuro(result.salaryResult.socialInsuranceBase)} of insured earnings.`
                  : `${formatEuro(-difference)} a year more than dividends alone.`}
              </p>
            ) : (
              <p>Dividends only, with no insured earnings from a salary.</p>
            )
          }
          chart={<SplitBar name="Where the profit goes" height={34} segments={mixSegments(result)} />}
          rows={[
            { label: 'Profit before your pay', value: formatEuro(input.profit) },
            { label: 'Gross salary', value: formatEuro(result.salary) },
            { label: 'Employer contributions', value: formatMinus(result.employerCost), note: 'Paid by your company' },
            { label: 'Corporate tax', value: formatMinus(result.corporateTax) },
            { label: 'Your contributions on salary', value: formatMinus(result.salaryResult.socialInsurance + result.salaryResult.gesy) },
            { label: 'Income tax on salary', value: formatMinus(result.salaryResult.incomeTax) },
            { label: 'Tax and GESY on the dividend', value: formatMinus(result.sdc + result.gesyOnDividend) },
            { label: 'Net salary', value: formatEuro(result.netSalary), color: 'var(--chart-net)' },
            { label: 'Net dividend', value: formatEuro(result.netDividend), color: 'var(--chart-si)' },
            { label: 'You keep', value: formatEuro(result.total), strong: true },
          ]}
        >
          <PrintButton onDeep />
        </CalculationSummary>
      }
    >
      {ready && (
        <>
          <Block title="Salary levels side by side" intro={`The same ${formatEuro(input.profit)} of profit, paid out in different ways.`}>
            <MixTable input={input} />
          </Block>
          <Block title="Cash is not the only thing that counts">
            <ul className="max-w-3xl list-disc space-y-2 pl-5">
              <li>A salary builds Social Insurance rights, such as pension and sickness benefit. A dividend does not.</li>
              <li>
                Paying no salary may not be accepted if you work in the company. Ask an adviser what level of insured earnings applies to
                you.
              </li>
              <li>Banks, landlords and permit offices often want to see regular pay.</li>
              <li>A real job or office in Cyprus is also one of the conditions of the 60-day tax residency rule.</li>
              <li>The Central Holiday Fund, accounting and audit fees are not included, and we assume no family deductions.</li>
            </ul>
          </Block>
        </>
      )}
      <NextSteps
        source="mix"
        reason={ready && result.salary > 0 && difference > 0 ? `This salary costs you about ${formatEuro(difference)} a year. Check if you need it.` : undefined}
      />
      {ready && (
        <Report
          title="Your salary and dividend summary"
          subtitle={`Tax year ${form.year}. ${form.domicile === 'nonDom' ? 'Cyprus non-dom' : 'Cyprus domiciled'}.`}
          sources={uniqueSources(RULES)}
          sections={[
            {
              title: 'Your mix',
              rows: [
                { label: 'Profit before your pay', value: formatEuro(input.profit) },
                { label: 'Gross salary', value: formatEuro(result.salary) },
                { label: 'Employer contributions', value: formatMinus(result.employerCost) },
                { label: 'Corporate tax', value: formatMinus(result.corporateTax) },
                { label: 'Net salary', value: formatEuro(result.netSalary) },
                { label: 'Net dividend', value: formatEuro(result.netDividend) },
                { label: 'You keep a year', value: formatEuro(result.total), strong: true },
              ],
            },
            {
              title: 'Other salary levels',
              rows: mixLevels(input).map((level) => ({
                label: level === 0 ? 'Dividends only' : `Salary of ${formatEuro(level)}`,
                value: formatEuro(calculateMix(input, level).total),
              })),
              notes: ['Accounting fees, the Central Holiday Fund and family deductions are not included.'],
            },
          ]}
        />
      )}
      <RulesUsed ids={RULES} />
    </ToolPage>
  )
}

export function MixTable({ input }: { input: MixInput }) {
  const rows = mixLevels(input).map((level) => calculateMix(input, level))
  const first = rows[0]
  if (!first) return null
  return (
    <div className="panel p-5 sm:p-7">
      <ul className="space-y-5">
        {rows.map((row) => (
          <li key={row.salary}>
            <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-4">
              <span className="font-medium">{row.salary === 0 ? 'Dividends only' : `Salary of ${formatEuro(row.salary)}`}</span>
              <span className="num">
                <strong>{formatEuro(row.total)}</strong>
                {row.salary > 0 && <span className="text-muted"> kept, {formatMinus(first.total - row.total)}</span>}
                {row.salary === 0 && <span className="text-muted"> kept</span>}
              </span>
            </div>
            <SplitBar name={row.salary === 0 ? 'Dividends only' : `Salary of ${formatEuro(row.salary)}`} segments={mixSegments(row)} />
          </li>
        ))}
      </ul>
      <div className="mt-6">
        <Legend segments={mixSegments(first)} />
      </div>
    </div>
  )
}

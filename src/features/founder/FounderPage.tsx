import { Link } from 'react-router'
import { CalculationSummary } from '../../components/cards/CalculationSummary'
import { Legend, SplitBar, type Segment } from '../../components/charts/Charts'
import { Notice, RulesUsed, uniqueSources } from '../../components/feedback/Feedback'
import { NextSteps } from '../../components/feedback/NextSteps'
import { CurrencyInput, NumberInput, PercentageInput, RangeSlider } from '../../components/forms/AmountInputs'
import { EligibilityQuestion, ToggleInput } from '../../components/forms/ChoiceInputs'
import { FormSection } from '../../components/forms/FormSection'
import { PrintButton, Report, type ReportRow } from '../../components/layout/Report'
import { Block, ToolPage } from '../../components/layout/ToolPage'
import { DOMICILE } from '../../data/taxParameters'
import { useSaved } from '../../hooks/useSaved'
import { atLeastZero, formatEuro, formatMinus, formatPercent } from '../../utils/money'
import {
  assessDomicile,
  calculateAlternative,
  calculateFounder,
  projectTenYears,
  type Domicile,
  type FounderInput,
  type FounderResult,
} from './engine'
import { FOUNDER_DEFAULTS, FOUNDER_KEY, founderInput, restoreFounder, type FounderForm } from './model'

const NAMES: Record<Domicile, string> = { nonDom: 'Cyprus non-dom', domiciled: 'Cyprus domiciled' }
const RULES = ['corporate-tax', 'sdc-dividends', 'sdc-interest', 'gesy', 'rental', 'non-dom', 'deemed-distribution']

function profitSegments(result: FounderResult): Segment[] {
  return [
    { label: 'Kept by you or the company', value: result.netDividend + result.retainedInCompany, color: 'var(--chart-net)' },
    { label: 'Corporate tax', value: result.corporateTax, color: 'var(--chart-tax)' },
    { label: 'Special Defence Contribution', value: result.sdcOnDividends, color: 'var(--chart-si)' },
    { label: 'GESY', value: result.gesyOnDividends, color: 'var(--chart-gesy)' },
  ]
}

export default function FounderPage() {
  const [form, update, reset] = useSaved<FounderForm>(FOUNDER_KEY, FOUNDER_DEFAULTS, restoreFounder)
  const input = founderInput(form)
  const domicile = assessDomicile({
    originCyprus: form.origin === null ? null : form.origin === 'cyprus',
    yearsResident: form.yearsResident,
  })
  // An unclear domicile is shown as domiciled, which is the less favourable result.
  const mine: Domicile = domicile === 'nonDom' ? 'nonDom' : 'domiciled'
  const results = { nonDom: calculateFounder(input, 'nonDom'), domiciled: calculateFounder(input, 'domiciled') }
  const result = results[mine]
  const hasInput = input.profit + input.bankInterest + input.bondInterest + input.rent > 0
  const headline = form.resident ? result.totalRetained : result.profitAfterTax
  const title = form.resident ? `Left after all taxes, ${NAMES[mine]}` : 'Company profit after Cyprus tax'

  return (
    <ToolPage
      title="Non-dom and founder simulator"
      lede="Follow your company profit from corporate tax to your own pocket, and see what non-dom status changes."
      onReset={reset}
      mobileResult={hasInput ? { label: 'Left after all taxes', value: formatEuro(headline) } : null}
      form={<FounderFields form={form} update={update} result={result} domicile={domicile} />}
      result={
        <CalculationSummary
          title={title}
          headline={hasInput ? formatEuro(headline) : null}
          emptyMessage="Enter a company profit to see your result."
          caption={
            form.resident ? (
              <p>
                {formatEuro(result.netPersonal)} for you, {formatEuro(result.retainedInCompany)} kept in the company
              </p>
            ) : (
              <p>Your own country decides how the dividend is taxed.</p>
            )
          }
          chart={
            input.profit > 0 ? (
              <SplitBar
                name="Where the company profit goes"
                height={34}
                segments={
                  form.resident
                    ? profitSegments(result)
                    : [
                        { label: 'Profit after tax', value: result.profitAfterTax, color: 'var(--chart-net)' },
                        { label: 'Corporate tax', value: result.corporateTax, color: 'var(--chart-tax)' },
                      ]
                }
              />
            ) : undefined
          }
          rows={[
            { label: 'Company profit', value: formatEuro(input.profit) },
            {
              label: `Corporate tax at ${formatPercent(result.corporateTaxRate)}`,
              value: formatMinus(result.corporateTax),
              color: 'var(--chart-tax)',
            },
            { label: 'Profit after tax', value: formatEuro(result.profitAfterTax), strong: !form.resident },
            ...(form.resident
              ? [
                  { label: 'Dividend paid to you', value: formatEuro(result.dividends) },
                  { label: 'Special Defence Contribution', value: formatMinus(result.sdc), color: 'var(--chart-si)' },
                  {
                    label: 'GESY',
                    value: formatMinus(result.gesy),
                    color: 'var(--chart-gesy)',
                    ...(result.gesyCapReached ? { note: 'Yearly cap reached' } : {}),
                  },
                  ...(input.rent > 0 ? [{ label: 'Income tax on rent', value: formatMinus(result.incomeTaxOnRent) }] : []),
                  { label: 'Net dividend', value: formatEuro(result.netDividend) },
                  { label: 'Total kept', value: formatEuro(result.totalRetained), color: 'var(--chart-net)', strong: true },
                ]
              : []),
          ]}
        >
          <PrintButton onDeep />
        </CalculationSummary>
      }
    >
      {hasInput && form.resident && (
        <>
          <DomicileComparison results={results} input={input} />
          <TenYears form={form} update={update} input={input} mine={mine} />
          <Alternative form={form} update={update} input={input} cyprus={result} mine={mine} />
          <Block title="What this simulator assumes">
            <ul className="max-w-3xl list-disc space-y-2 pl-5">
              <li>Taxable company profit equals the profit you enter. Losses and special reliefs can change it.</li>
              <li>You hold the shares personally and are tax resident in Cyprus for the whole year.</li>
              <li>Salary and other income use the yearly GESY cap before dividends do. Their own tax is not included here.</li>
              <li>Rent gets the flat 20% deduction for buildings. Loan interest and capital allowances are left out.</li>
              <li>Accounting, audit, company fees and VAT are not included.</li>
            </ul>
            <p className="mt-5 max-w-3xl">
              Do you also want to pay yourself?{' '}
              <Link className="link" to="/salary-or-dividend">
                Compare a salary with a dividend
              </Link>
              .
            </p>
            <p className="mt-3 max-w-3xl">
              A lower tax figure is not a guaranteed saving. Substance, treaties and anti-abuse rules all matter. Read more about{' '}
              <Link className="link" to="/guides/cyprus-corporate-tax">
                corporate tax and dividends
              </Link>
              .
            </p>
          </Block>
        </>
      )}
      <NextSteps
        source="founder"
        reason={
          hasInput && form.resident && results.nonDom.totalRetained > results.domiciled.totalRetained
            ? `About ${formatEuro(results.nonDom.totalRetained - results.domiciled.totalRetained)} a year here depends on your domicile status.`
            : undefined
        }
      />
      {hasInput && <FounderReport form={form} input={input} results={results} mine={mine} />}
      <RulesUsed ids={RULES} />
    </ToolPage>
  )
}

function FounderFields({
  form,
  update,
  result,
  domicile,
}: {
  form: FounderForm
  update: (change: Partial<FounderForm>) => void
  result: FounderResult
  domicile: ReturnType<typeof assessDomicile>
}) {
  return (
    <>
      <FormSection title="Your company">
        <EligibilityQuestion
          label="Tax year of payment"
          value={form.year}
          options={[
            { value: 2026, label: '2026' },
            { value: 2027, label: '2027' },
          ]}
          onChange={(year) => update({ year })}
        />
        <div>
          <CurrencyInput
            label="Company profit before tax"
            value={form.profit}
            onChange={(profit) => update({ profit })}
            max={1_000_000_000}
          />
          <RangeSlider
            label="Company profit before tax, slider"
            value={form.profit ?? 0}
            min={0}
            max={500_000}
            step={5_000}
            valueText={formatEuro(form.profit ?? 0)}
            onChange={(profit) => update({ profit })}
          />
        </div>
        <EligibilityQuestion
          label="When was the profit earned?"
          why="Profits from before 2026 keep the old rates: 12.5% corporate tax and, for domiciled shareholders, 17% on dividends."
          value={form.profitPeriod}
          options={[
            { value: 'from2026', label: '2026 or later' },
            { value: 'before2026', label: 'Before 2026' },
          ]}
          onChange={(profitPeriod) => update({ profitPeriod })}
        />
        <ToggleInput
          label="Pay out all profit as a dividend"
          hint={`After tax there is ${formatEuro(result.profitAfterTax)} to pay out.`}
          checked={form.payEverything}
          onChange={(payEverything) => update({ payEverything })}
        />
        {!form.payEverything && (
          <>
            <CurrencyInput label="Dividend to pay out" value={form.dividends} onChange={(dividends) => update({ dividends })} />
            {result.dividendsWereLimited && (
              <Notice tone="warning">
                <p>That is more than the profit after tax. We use {formatEuro(result.dividends)}.</p>
              </Notice>
            )}
          </>
        )}
      </FormSection>

      <FormSection title="Your tax status">
        <EligibilityQuestion
          label="Are you a Cyprus tax resident?"
          why="Special Defence Contribution and GESY on dividends depend on where you are tax resident."
          value={form.resident ? 'yes' : 'no'}
          options={[
            { value: 'yes', label: 'Yes, or I will be' },
            { value: 'no', label: 'No' },
          ]}
          onChange={(answer) => update({ resident: answer === 'yes' })}
        />
        {form.resident ? (
          <>
            <EligibilityQuestion
              label="Where is your domicile of origin?"
              hint="Usually your father’s home country when you were born."
              value={form.origin}
              options={[
                { value: 'abroad', label: 'Outside Cyprus' },
                { value: 'cyprus', label: 'Cyprus' },
              ]}
              onChange={(origin) => update({ origin })}
            />
            <NumberInput
              label="Years you were tax resident in Cyprus, out of the last 20"
              hint="Do not count the year you are calculating."
              value={form.yearsResident}
              onChange={(yearsResident) => update({ yearsResident })}
              max={DOMICILE.windowYears}
              required
            />
            <DomicileNotice outcome={domicile} />
          </>
        ) : (
          <Notice>
            <p>
              Cyprus still taxes the company. We do not estimate your personal tax, because it depends on the country where you are
              resident. Not sure?{' '}
              <Link className="link" to="/residency-counter">
                Check your tax residency
              </Link>
              .
            </p>
          </Notice>
        )}
      </FormSection>

      {form.resident && (
        <FormSection title="Interest, rent and other income" description="Optional. These share one yearly GESY cap with your dividends." collapsible>
          <CurrencyInput label="Bank interest a year" value={form.bankInterest} onChange={(bankInterest) => update({ bankInterest })} />
          <CurrencyInput
            label="Government bond interest a year"
            hint="Cyprus or other EU government bonds."
            value={form.bondInterest}
            onChange={(bondInterest) => update({ bondInterest })}
          />
          <CurrencyInput
            label="Gross rent from buildings a year"
            value={form.rent}
            onChange={(rent) => update({ rent })}
          />
          <CurrencyInput
            label="Salary and other taxable income a year"
            why="This income fills the lower tax bands and the GESY cap first. We do not add it to your result."
            value={form.otherIncome}
            onChange={(otherIncome) => update({ otherIncome })}
          />
        </FormSection>
      )}
    </>
  )
}

function DomicileNotice({ outcome }: { outcome: ReturnType<typeof assessDomicile> }) {
  if (outcome === 'incomplete') return null
  if (outcome === 'nonDom')
    return (
      <Notice>
        <p>You appear to be non-domiciled. You still need to declare it to the Tax Department.</p>
      </Notice>
    )
  if (outcome === 'domiciled')
    return (
      <Notice tone="warning">
        <p>
          With {DOMICILE.deemedDomicileAfterYears} or more resident years you are treated as domiciled. People with a foreign domicile
          of origin can extend non-dom status for five years for {formatEuro(DOMICILE.extensionFeePerPeriod)}, up to twice. That fee is
          not included here.
        </p>
      </Notice>
    )
  return (
    <Notice tone="warning">
      <p>
        With a Cyprus domicile of origin, non-dom status is possible only in special cases after a long time abroad. We show the
        domiciled result. Ask a tax adviser.
      </p>
    </Notice>
  )
}

function DomicileComparison({ results, input }: { results: Record<Domicile, FounderResult>; input: FounderInput }) {
  const difference = results.nonDom.totalRetained - results.domiciled.totalRetained
  const rows: [string, (r: FounderResult) => number][] = [
    ['Corporate tax', (r) => r.corporateTax],
    ['Dividend paid', (r) => r.dividends],
    ['Special Defence Contribution', (r) => r.sdc],
    ['GESY', (r) => r.gesy],
    ...(input.rent > 0 ? [['Income tax on rent', (r: FounderResult) => r.incomeTaxOnRent] as [string, (r: FounderResult) => number]] : []),
    ['Net dividend', (r) => r.netDividend],
    ['Kept in the company', (r) => r.retainedInCompany],
    ['Total kept', (r) => r.totalRetained],
  ]
  return (
    <Block
      title="Non-dom and domiciled, side by side"
      intro={
        difference > 0
          ? `With the same income, non-dom status is worth about ${formatEuro(difference)} a year here.`
          : 'With these figures, domicile makes no difference.'
      }
    >
      <div className="panel p-5 sm:p-7">
        {input.profit > 0 && (
          <div className="mb-7 space-y-4">
            {(['nonDom', 'domiciled'] as const).map((id) => (
              <div key={id}>
                <p className="mb-1.5 font-medium">{NAMES[id]}</p>
                <SplitBar name={`${NAMES[id]}, company profit`} segments={profitSegments(results[id])} />
              </div>
            ))}
            <Legend segments={profitSegments(results.domiciled)} />
          </div>
        )}
        <ComparisonTable
          caption="Non-dom and domiciled compared"
          columns={[NAMES.nonDom, NAMES.domiciled]}
          rows={rows.map(([label, pick]) => ({ label, values: [pick(results.nonDom), pick(results.domiciled)], strong: label === 'Total kept' }))}
        />
      </div>
    </Block>
  )
}

function ComparisonTable({
  caption,
  columns,
  rows,
}: {
  caption: string
  columns: string[]
  rows: { label: string; values: number[]; strong?: boolean }[]
}) {
  return (
    <table className="w-full">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className="text-right align-bottom">
          <td />
          {columns.map((column) => (
            <th key={column} scope="col" className="pb-2 pl-3 font-semibold">
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.label} className={`border-t border-line ${row.strong ? 'font-bold' : ''}`}>
            <th scope="row" className="py-2.5 text-left">
              {row.label}
            </th>
            {row.values.map((value, index) => (
              <td key={columns[index]} className="num py-2.5 pl-3 text-right">
                {formatEuro(value)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function TenYears({
  form,
  update,
  input,
  mine,
}: {
  form: FounderForm
  update: (change: Partial<FounderForm>) => void
  input: FounderInput
  mine: Domicile
}) {
  const options = { profitGrowth: atLeastOr(form.growth) / 100, yearsAlreadyResident: atLeastZero(form.yearsResident) }
  const years = projectTenYears(input, mine, options)
  const domiciled = projectTenYears(input, 'domiciled', options)
  const last = years[9]
  const lastDomiciled = domiciled[9]
  const max = Math.max(...years.map((year) => year.totalRetained), 1)
  const switchYear = mine === 'nonDom' ? years.find((year) => year.domicile === 'domiciled') : undefined
  return (
    <Block
      title={`Ten years at this pace: ${formatEuro(last?.cumulative ?? 0)}`}
      intro={
        mine === 'nonDom' && last && lastDomiciled && last.cumulative > lastDomiciled.cumulative
          ? `As a domiciled resident the total would be ${formatEuro(lastDomiciled.cumulative)}. Amounts are in today’s rules and before any investment return.`
          : 'Amounts are in today’s rules and before any investment return.'
      }
    >
      <div className="panel grid gap-8 p-5 sm:p-7 lg:grid-cols-[16rem_1fr]">
        <PercentageInput
          label="Yearly profit growth"
          hint="Use a minus sign for a decline."
          value={form.growth}
          onChange={(growth) => update({ growth })}
          min={-50}
          max={100}
        />
        <div>
          <table className="w-full">
            <caption className="sr-only">Total kept each year for ten years</caption>
            <thead className="text-sm text-muted">
              <tr>
                <th className="pb-2 text-left font-medium">Year</th>
                <th className="pb-2 text-left font-medium">Kept that year</th>
                <th className="pb-2 text-right font-medium">Running total</th>
              </tr>
            </thead>
            <tbody>
              {years.map((year) => (
                <tr key={year.calendarYear} className="border-t border-line">
                  <th scope="row" className="num w-16 py-2 text-left font-medium">
                    {year.calendarYear}
                  </th>
                  <td className="w-full py-2">
                    <span className="flex items-center gap-3">
                      <span className="num w-24 shrink-0">{formatEuro(year.totalRetained)}</span>
                      <span aria-hidden className="hidden h-3 flex-1 sm:block">
                        <span
                          className="block h-full rounded-sm"
                          style={{
                            width: `${(year.totalRetained / max) * 100}%`,
                            background: year.domicile === 'nonDom' ? 'var(--chart-net)' : 'var(--chart-tax)',
                          }}
                        />
                      </span>
                    </span>
                  </td>
                  <td className="num py-2 pl-3 text-right font-semibold">{formatEuro(year.cumulative)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {switchYear && (
            <div className="mt-5">
              <Notice tone="warning">
                <p>
                  From {switchYear.calendarYear} you reach {DOMICILE.deemedDomicileAfterYears} resident years, so we switch you to the
                  domiciled rules.
                </p>
              </Notice>
            </div>
          )}
        </div>
      </div>
    </Block>
  )
}

const atLeastOr = (value: number | null) => (value === null || !Number.isFinite(value) ? 0 : value)

function Alternative({
  form,
  update,
  input,
  cyprus,
  mine,
}: {
  form: FounderForm
  update: (change: Partial<FounderForm>) => void
  input: FounderInput
  cyprus: FounderResult
  mine: Domicile
}) {
  if (input.profit === 0) return null
  const share = cyprus.profitAfterTax > 0 ? cyprus.dividends / cyprus.profitAfterTax : 0
  const other = calculateAlternative(input.profit, share, {
    corporateRate: atLeastZero(form.altCorporate) / 100,
    dividendRate: atLeastZero(form.altDividend) / 100,
    socialRate: atLeastZero(form.altSocial) / 100,
  })
  const name = form.altName.trim() || 'Other country'
  const ready = form.altCorporate !== null && form.altDividend !== null
  return (
    <Block
      title="Compare with another country"
      intro="You enter the rates. We apply them to the same profit and the same payout share, and compare only the company and its dividend."
    >
      <div className="panel space-y-7 p-5 sm:p-7">
        <ToggleInput label="Add a comparison" checked={form.compare} onChange={(compare) => update({ compare })} />
        {form.compare && (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label htmlFor="alt-name" className="mb-1.5 block font-semibold">
                  Country name
                </label>
                <input
                  id="alt-name"
                  className="control"
                  maxLength={40}
                  value={form.altName}
                  onChange={(event) => update({ altName: event.target.value })}
                />
              </div>
              <PercentageInput label="Corporate tax" value={form.altCorporate} onChange={(altCorporate) => update({ altCorporate })} />
              <PercentageInput label="Tax on dividends" value={form.altDividend} onChange={(altDividend) => update({ altDividend })} />
              <PercentageInput
                label="Social charge on dividends"
                value={form.altSocial}
                onChange={(altSocial) => update({ altSocial })}
              />
            </div>
            {ready ? (
              <ComparisonTable
                caption={`Cyprus and ${name} compared`}
                columns={[NAMES[mine], name]}
                rows={[
                  { label: 'Corporate tax', values: [cyprus.corporateTax, other.corporateTax] },
                  { label: 'Dividend paid', values: [cyprus.dividends, other.dividends] },
                  {
                    label: 'Tax and social charges on it',
                    values: [cyprus.sdcOnDividends + cyprus.gesyOnDividends, other.dividendTax + other.social],
                  },
                  { label: 'Net dividend', values: [cyprus.netDividend, other.netDividend] },
                  { label: 'Kept in the company', values: [cyprus.retainedInCompany, other.retainedInCompany] },
                  {
                    label: 'Total kept',
                    values: [cyprus.netDividend + cyprus.retainedInCompany, other.totalRetained],
                    strong: true,
                  },
                ]}
              />
            ) : (
              <p className="text-muted">Enter the corporate and dividend rates to see the comparison.</p>
            )}
            <Notice tone="warning">
              <p>
                Flat rates hide a lot: allowances, progressive bands, trade taxes, exit taxes and what social charges pay for. Treat
                this as a first look and not as a ranking of countries.
              </p>
            </Notice>
          </>
        )}
      </div>
    </Block>
  )
}

function FounderReport({
  form,
  input,
  results,
  mine,
}: {
  form: FounderForm
  input: FounderInput
  results: Record<Domicile, FounderResult>
  mine: Domicile
}) {
  const r = results[mine]
  const exact = (value: number) => formatEuro(value, { cents: true })
  const optional = (label: string, value: number): ReportRow[] => (value > 0 ? [{ label, value: exact(value) }] : [])
  const company: ReportRow[] = [
    { label: 'Company profit before tax', value: exact(input.profit) },
    { label: `Corporate tax at ${formatPercent(r.corporateTaxRate)}`, value: formatMinus(r.corporateTax, { cents: true }) },
    { label: 'Profit after tax', value: exact(r.profitAfterTax), strong: true },
  ]
  return (
    <Report
      title="Your company and dividend summary"
      subtitle={`Tax year ${form.year}. ${form.resident ? NAMES[mine] : 'Shareholder not tax resident in Cyprus'}.`}
      sources={uniqueSources(RULES)}
      sections={[
        { title: 'Company', rows: company },
        ...(form.resident
          ? [
              {
                title: 'You',
                rows: [
                  { label: 'Dividend paid', value: exact(r.dividends) },
                  ...optional('Bank interest', input.bankInterest),
                  ...optional('Government bond interest', input.bondInterest),
                  ...optional('Gross rent', input.rent),
                  { label: 'Special Defence Contribution', value: formatMinus(r.sdc, { cents: true }) },
                  { label: 'GESY', value: formatMinus(r.gesy, { cents: true }) },
                  ...(input.rent > 0 ? [{ label: 'Income tax on rent', value: formatMinus(r.incomeTaxOnRent, { cents: true }) }] : []),
                  { label: 'Your income after personal taxes', value: exact(r.netPersonal), strong: true },
                  { label: 'Kept in the company', value: exact(r.retainedInCompany) },
                  { label: 'Total kept', value: exact(r.totalRetained), strong: true },
                ],
              },
              {
                title: 'Non-dom and domiciled compared',
                rows: (['nonDom', 'domiciled'] as const).map((id) => ({
                  label: `Total kept, ${NAMES[id]}`,
                  value: exact(results[id].totalRetained),
                })),
              },
            ]
          : []),
        {
          title: 'Your assumptions',
          rows: [
            { label: 'Profit earned', value: form.profitPeriod === 'from2026' ? '2026 or later' : 'Before 2026' },
            ...(form.resident ? [{ label: 'Resident years in the last 20', value: String(form.yearsResident ?? 'Not given') }] : []),
            ...optional('Salary and other income, used for bands and the GESY cap', input.otherIncome),
          ],
          notes: ['Taxable profit is assumed to equal the profit entered. Special reliefs, losses and running costs are not included.'],
        },
      ]}
    />
  )
}

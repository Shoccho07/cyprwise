import { ChevronDown } from 'lucide-react'
import { Link } from 'react-router'
import { CalculationSummary } from '../../components/cards/CalculationSummary'
import { BandBreakdown, SplitBar } from '../../components/charts/Charts'
import { ConditionItem, Notice, RulesUsed, uniqueSources } from '../../components/feedback/Feedback'
import { NextSteps } from '../../components/feedback/NextSteps'
import { CurrencyInput, NumberInput, RangeSlider } from '../../components/forms/AmountInputs'
import { DateInput, EligibilityQuestion, SelectInput, ToggleInput } from '../../components/forms/ChoiceInputs'
import { FormSection } from '../../components/forms/FormSection'
import { PrintButton, Report, type ReportRow } from '../../components/layout/Report'
import { Block, ToolPage } from '../../components/layout/ToolPage'
import { CONTRIBUTION_LIMITS, TAX_PARAMETERS } from '../../data/taxParameters'
import { useSaved } from '../../hooks/useSaved'
import { formatEuro, formatMinus, formatPercent } from '../../utils/money'
import { EXEMPTION_NAMES, type EligibilityResult, type EligibilityStatus } from './eligibility'
import type { SalaryResult } from './engine'
import { salarySegments } from './segments'
import { evaluateSalary, restoreSalary, SALARY_DEFAULTS, SALARY_KEY, type SalaryForm, type SalaryOutcome } from './model'

const YES_NO = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
] as const

const STATUS_TEXT: Record<EligibilityStatus, string> = {
  likely: 'You appear to qualify',
  check: 'Ask an adviser',
  incomplete: 'More answers needed',
  no: 'You do not appear to qualify',
}

export default function SalaryPage() {
  const [form, update, reset] = useSaved<SalaryForm>(SALARY_KEY, SALARY_DEFAULTS, restoreSalary)
  const outcome = evaluateSalary(form)
  const ruleIds = [
    'pit-bands',
    'si-rate',
    `si-ceiling-${form.year}`,
    'gesy',
    'contributions-cap',
    ...(form.newArrival ? ['exemption-50', 'exemption-25', 'exemption-20', 'exemption-combination'] : []),
    'family-children',
    'family-income-limits',
    'housing',
    'energy',
    'home-insurance',
  ]

  return (
    <ToolPage
      title="Cyprus salary calculator"
      lede="See what reaches your bank account, and check if a new-arrival exemption could lower your tax."
      onReset={reset}
      mobileResult={
        outcome ? { label: 'Take-home pay a month', value: formatEuro(outcome.shown.result.netPerPayment) } : null
      }
      form={<SalaryFormFields form={form} update={update} />}
      result={<SalarySummary form={form} outcome={outcome} update={update} />}
    >
      {outcome && (
        <>
          {form.newArrival && <Exemptions outcome={outcome} />}
          <Block title="Your income tax, band by band" intro="Each rate applies only to the slice of income inside its band.">
            <div className="panel grid gap-8 p-5 sm:p-7 lg:grid-cols-2 lg:gap-12">
              <BandBreakdown bands={outcome.shown.result.bands} />
              <TaxFacts result={outcome.shown.result} />
            </div>
          </Block>
          <HowCalculated outcome={outcome} />
          <NextSteps
            source="salary"
            reason={
              outcome.best
                ? `The exemption is worth about ${formatEuro(outcome.best.result.net - outcome.standard.net)} a year, and the Tax Department will want proof.`
                : undefined
            }
          />
          <SalaryReport form={form} outcome={outcome} ruleIds={ruleIds} />
        </>
      )}
      <RulesUsed ids={ruleIds} />
    </ToolPage>
  )
}

function SalaryFormFields({ form, update }: { form: SalaryForm; update: (change: Partial<SalaryForm>) => void }) {
  const family = form.household !== 'single'
  return (
    <>
      <FormSection title="Your pay">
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
            label="Gross pay for a full year"
            hint="Before any deductions. Include a 13th salary if you get one."
            value={form.gross}
            onChange={(gross) => update({ gross })}
            required
            max={10_000_000}
          />
          <RangeSlider
            label="Gross pay for a full year, slider"
            value={form.gross ?? 0}
            min={12_000}
            max={200_000}
            step={500}
            valueText={formatEuro(form.gross ?? 0)}
            onChange={(gross) => update({ gross })}
          />
        </div>
        <EligibilityQuestion
          label="How many salaries a year?"
          why="Many Cyprus employers pay a 13th salary in December. It does not change your yearly tax here, only the size of each payment."
          value={form.payments}
          options={[
            { value: 12, label: '12 salaries' },
            { value: 13, label: '13 salaries' },
          ]}
          onChange={(payments) => update({ payments })}
        />
      </FormSection>

      <FormSection title="New to working in Cyprus?">
        <ToggleInput
          label="I moved to Cyprus for work, or plan to"
          hint="We will ask a few questions to check three income tax exemptions."
          checked={form.newArrival}
          onChange={(newArrival) => update({ newArrival })}
        />
        {form.newArrival && <ArrivalQuestions form={form} update={update} />}
      </FormSection>

      <FormSection
        title="Family and home"
        description="Optional. Children, rent and a mortgage can lower your tax."
        collapsible
      >
        <SelectInput
          label="Your household"
          why="Income limits and child deductions depend on your household. A single parent, or a parent with full custody, gets double the child deduction."
          value={form.household}
          options={[
            { value: 'single', label: 'Single, no dependent children' },
            { value: 'couple', label: 'Married, civil partners, or a couple with a child' },
            { value: 'singleParent', label: 'Single parent or full custody' },
          ]}
          onChange={(household) => update({ household })}
        />
        {family && (
          <>
            <NumberInput
              label="Dependent children"
              hint="Under 18, or students up to 24."
              value={form.children}
              onChange={(children) => update({ children })}
              max={20}
            />
            <CurrencyInput
              label="Other family income a year"
              hint="Your partner’s gross income and any other income of the family."
              why="The new deductions stop when total family income passes a limit. We only use this number to check the limit."
              value={form.otherFamilyIncome}
              onChange={(otherFamilyIncome) => update({ otherFamilyIncome })}
            />
          </>
        )}
        <CurrencyInput
          label="Your share of rent or mortgage interest a year"
          hint="For your main home in Cyprus. We use up to €2,000."
          value={form.housingCost}
          onChange={(housingCost) => update({ housingCost })}
        />
        <CurrencyInput
          label="Energy upgrades or an electric vehicle"
          hint="What you paid this year, after grants. We use up to €1,000."
          value={form.energyCost}
          onChange={(energyCost) => update({ energyCost })}
        />
        <CurrencyInput
          label="Home insurance a year"
          hint="Cover against natural disasters. We use up to €500."
          value={form.homeInsurance}
          onChange={(homeInsurance) => update({ homeInsurance })}
        />
      </FormSection>

      <FormSection title="Pension, insurance and donations" description="Optional. For people who already make these payments." collapsible>
        <CurrencyInput
          label="Your pension or provident fund contributions a year"
          hint={`Up to ${formatPercent(CONTRIBUTION_LIMITS.pensionShareOfPay, 0)} of pay counts.`}
          why="These payments lower your taxable income. We do not subtract them from your take-home pay, because they are your own choice."
          value={form.pensionContribution}
          onChange={(pensionContribution) => update({ pensionContribution })}
        />
        <CurrencyInput
          label="Your medical fund contributions a year"
          hint={`Up to ${formatPercent(CONTRIBUTION_LIMITS.medicalFundShareOfIncome, 0)} of income counts.`}
          value={form.medicalFund}
          onChange={(medicalFund) => update({ medicalFund })}
        />
        <CurrencyInput
          label="Life insurance premium a year"
          value={form.lifePremium}
          onChange={(lifePremium) => update({ lifePremium })}
        />
        {Boolean(form.lifePremium) && (
          <CurrencyInput
            label="Sum insured on that policy"
            hint={`The premium counts up to ${formatPercent(CONTRIBUTION_LIMITS.lifePremiumShareOfSumInsured, 0)} of this amount.`}
            value={form.lifeSumInsured}
            onChange={(lifeSumInsured) => update({ lifeSumInsured })}
          />
        )}
        <CurrencyInput
          label="Donations to approved charities a year"
          value={form.donations}
          onChange={(donations) => update({ donations })}
        />
      </FormSection>
    </>
  )
}

function ArrivalQuestions({ form, update }: { form: SalaryForm; update: (change: Partial<SalaryForm>) => void }) {
  const longAway = form.yearsAway !== null && form.yearsAway !== 'under7'
  return (
    <div className="space-y-7 border-t border-line pt-7">
      <DateInput
        label="First day of your job in Cyprus"
        why="Each exemption has its own start dates and lasts a fixed number of years."
        min="2000-01-01"
        max="2035-12-31"
        value={form.startDate}
        onChange={(startDate) => update({ startDate })}
      />
      <EligibilityQuestion
        label="How long were you not a Cyprus tax resident before that day?"
        hint="Count full tax years in a row, right up to the start."
        value={form.yearsAway}
        options={[
          { value: 'under7', label: 'Under 7 years' },
          { value: '7to9', label: '7 to 9' },
          { value: '10to14', label: '10 to 14' },
          { value: '15plus', label: '15 or more, or never resident' },
        ]}
        onChange={(yearsAway) => update({ yearsAway })}
      />
      <EligibilityQuestion
        label="Did you work in Cyprus before?"
        hint="Ignore occasional work of up to 120 days in a year."
        value={form.priorWork}
        options={[
          { value: 'never', label: 'Never' },
          { value: 'over15', label: 'More than 15 years ago' },
          { value: 'within15', label: 'In the last 15 years' },
        ]}
        onChange={(priorWork) => update({ priorWork })}
      />
      <EligibilityQuestion
        label="Were you employed abroad for the three years just before?"
        hint="By an employer that is not based in Cyprus."
        value={form.abroadThreeYears}
        options={YES_NO}
        onChange={(abroadThreeYears) => update({ abroadThreeYears })}
      />
      <EligibilityQuestion
        label="Were you ever a Cyprus tax resident in the past?"
        why="The 25% exemption is only for people coming back to Cyprus."
        value={form.formerResident}
        options={YES_NO}
        onChange={(formerResident) => update({ formerResident })}
      />
      {form.formerResident === 'yes' && longAway && (
        <>
          <EligibilityQuestion
            label="Full-time work abroad in the 7 years before you started"
            value={form.monthsAbroad}
            options={[
              { value: 'under36', label: 'Under 3 years' },
              { value: '36to83', label: '3 to 7 years' },
              { value: '84', label: 'All 7 years' },
            ]}
            onChange={(monthsAbroad) => update({ monthsAbroad })}
          />
          <EligibilityQuestion
            label="Do you have a university degree?"
            why="With a degree, 36 months of full-time work abroad are enough. Without one, you need 84."
            value={form.degree}
            options={YES_NO}
            onChange={(degree) => update({ degree })}
          />
        </>
      )}
    </div>
  )
}

function SalarySummary({
  form,
  outcome,
  update,
}: {
  form: SalaryForm
  outcome: SalaryOutcome | null
  update: (change: Partial<SalaryForm>) => void
}) {
  if (!outcome) {
    return (
      <CalculationSummary
        title={`Take-home pay a month, ${form.year}`}
        headline={null}
        emptyMessage="Enter your gross pay to see your result."
        rows={[]}
      />
    )
  }
  const { result, id } = outcome.shown
  const segments = salarySegments(result)
  const color = (label: string) => segments.find((s) => s.label === label)?.color ?? ''
  return (
    <CalculationSummary
      title={form.payments === 13 ? `Each of 13 salaries, after tax, ${form.year}` : `Take-home pay a month, ${form.year}`}
      headline={formatEuro(result.netPerPayment)}
      emptyMessage=""
      caption={
        <p>
          {formatEuro(result.net)} a year
          {id === 'none' ? '' : `, with the ${EXEMPTION_NAMES[id]}`}
        </p>
      }
      chart={<SplitBar segments={segments} name="Where your gross pay goes" height={34} />}
      rows={[
        { label: 'Gross pay', value: formatEuro(result.gross) },
        { label: 'Income tax', value: formatMinus(result.incomeTax), color: color('Income tax') },
        { label: 'Social Insurance', value: formatMinus(result.socialInsurance), color: color('Social Insurance') },
        { label: 'GESY health system', value: formatMinus(result.gesy), color: color('GESY') },
        { label: 'Total deductions', value: formatMinus(result.totalDeductions), note: `${formatPercent(result.totalDeductionRate)} of gross pay` },
        { label: 'Take-home pay', value: formatEuro(result.net), color: color('Take-home pay'), strong: true },
      ]}
    >
      <div className="space-y-5">
        {outcome.best && (
          <button
            type="button"
            className="btn btn-ghost w-full"
            onClick={() => update({ view: form.view === 'best' ? 'standard' : 'best' })}
          >
            {form.view === 'best' ? 'Show without the exemption' : `Show with the ${EXEMPTION_NAMES[outcome.best.id]}`}
          </button>
        )}
        <PrintButton onDeep />
        <p>
          <Link to="/cost-of-living" className="link">
            Compare this salary with living costs
          </Link>
        </p>
      </div>
    </CalculationSummary>
  )
}

function Exemptions({ outcome }: { outcome: SalaryOutcome }) {
  const { best, standard } = outcome
  const benefit = best ? best.result.net - standard.net : 0
  return (
    <Block
      title="Exemptions for new arrivals"
      intro="An estimate from your answers. The Tax Department decides, so keep proof of where you lived and worked."
    >
      {best && (
        <div className="panel mb-6 p-5 sm:p-7">
          <p className="text-xl font-bold tracking-tight">
            The {EXEMPTION_NAMES[best.id]} could leave you <span className="num">{formatEuro(benefit)}</span> more a year.
          </p>
          <div className="mt-5 space-y-4">
            {[
              { name: 'Standard taxation', result: standard },
              { name: `With the ${EXEMPTION_NAMES[best.id]}`, result: best.result },
            ].map(({ name, result }) => (
              <div key={name}>
                <div className="mb-1.5 flex flex-wrap justify-between gap-x-4">
                  <span className="font-medium">{name}</span>
                  <span className="num text-muted">
                    {formatEuro(result.net)} net, {formatEuro(result.incomeTax)} income tax
                  </span>
                </div>
                <SplitBar name={name} segments={salarySegments(result)} />
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="grid items-start gap-4 lg:grid-cols-3">
        {outcome.eligibility.map((entry) => (
          <ExemptionCard key={entry.id} entry={entry} />
        ))}
      </div>
      {(outcome.firstYear || outcome.startsLater) && (
        <div className="mt-6">
          <Notice>
            {outcome.firstYear ? (
              <p>
                You start during {outcome.input.year}, so you are paid for about {outcome.firstYear.months.toFixed(1)} months.
                For that part of the year you would earn {formatEuro(outcome.firstYear.result.gross)} and keep{' '}
                <strong>{formatEuro(outcome.firstYear.result.net)}</strong>.{' '}
                {outcome.firstYear.exemptionLost &&
                  'That is below the pay threshold for the year, so we leave the exemption out of this figure. Ask an adviser how it is tested in a part year. '}
                All other figures on this page are for a full year.
              </p>
            ) : (
              <p>Your job starts after {outcome.input.year}. The figures show what a full year would look like under {outcome.input.year} rules.</p>
            )}
          </Notice>
        </div>
      )}
    </Block>
  )
}

function ExemptionCard({ entry }: { entry: EligibilityResult }) {
  const tone = entry.status === 'likely' ? 'text-emerald-ink' : entry.status === 'no' ? 'text-muted' : 'text-copper-ink'
  return (
    <details className="panel" open={entry.status !== 'no'}>
      <summary className="flex items-start justify-between gap-3 rounded-panel p-5">
        <span>
          <span className="block font-bold">{EXEMPTION_NAMES[entry.id]}</span>
          <span className={`font-semibold ${tone}`}>{STATUS_TEXT[entry.status]}</span>
        </span>
        <ChevronDown aria-hidden className="details-chevron mt-0.5 shrink-0 text-navy" />
      </summary>
      <div className="px-5 pb-5">
        <ul>
          {entry.criteria.map((criterion) => (
            <ConditionItem key={criterion.text} met={criterion.met} label={criterion.text} />
          ))}
        </ul>
        {entry.note && <p className="mt-2 text-sm text-muted">{entry.note}</p>}
      </div>
    </details>
  )
}

function TaxFacts({ result }: { result: SalaryResult }) {
  const facts = [
    {
      value: formatPercent(result.effectiveTaxRate),
      label: 'Effective tax rate',
      text: 'Income tax as a share of all your gross pay.',
    },
    {
      value: formatPercent(result.marginalTaxRate, 0),
      label: 'Marginal tax rate',
      text: 'The rate on the last euro you earn.',
    },
    {
      value: formatEuro(result.keepFromNext100, { cents: true }),
      label: 'Kept from your next €100',
      text: 'After income tax, Social Insurance and GESY.',
    },
  ]
  return (
    <dl className="divide-y divide-line self-start">
      {facts.map((fact) => (
        <div key={fact.label} className="py-4 first:pt-0">
          <dt className="font-semibold">{fact.label}</dt>
          <dd>
            <span className="num block text-3xl font-bold tracking-tight">{fact.value}</span>
            <span className="text-[0.95rem] text-muted">{fact.text}</span>
          </dd>
        </div>
      ))}
    </dl>
  )
}

function steps({ shown, input }: SalaryOutcome): ReportRow[] {
  const r = shown.result
  const optional = (label: string, amount: number): ReportRow[] =>
    amount > 0 ? [{ label, value: formatMinus(amount) }] : []
  return [
    { label: 'Gross pay', value: formatEuro(r.gross) },
    ...(shown.id === 'none' ? [] : optional(EXEMPTION_NAMES[shown.id], r.exemptIncome)),
    {
      label:
        r.contributionsClaimed > r.contributionsLimit
          ? `Contributions, limited to one fifth of income (you paid ${formatEuro(r.contributionsClaimed)})`
          : 'Social Insurance, GESY and other contributions',
      value: formatMinus(r.contributionsDeducted),
    },
    ...optional('Deduction for children', r.childDeduction),
    ...optional('Rent or mortgage interest', r.housingDeduction),
    ...optional('Energy upgrades or electric vehicle', r.energyDeduction),
    ...optional('Home insurance', r.homeInsuranceDeduction),
    ...optional('Donations', r.donationsDeduction),
    { label: 'Taxable income', value: formatEuro(r.taxableIncome), strong: true },
    { label: `Income tax from the ${input.year} bands`, value: formatEuro(r.incomeTax), strong: true },
  ]
}

function HowCalculated({ outcome }: { outcome: SalaryOutcome }) {
  const { result } = outcome.shown
  const rules = TAX_PARAMETERS[outcome.input.year]
  const claimsIncomeTested =
    outcome.input.housingCost + outcome.input.energyCost > 0 || (outcome.input.children > 0 && outcome.input.household !== 'single')
  return (
    <details className="panel">
      <summary className="flex items-center justify-between gap-4 rounded-panel p-5 hover:bg-mist/50 sm:p-7">
        <h2 className="text-xl">How did we calculate this?</h2>
        <ChevronDown aria-hidden className="details-chevron shrink-0 text-navy" />
      </summary>
      <div className="grid gap-8 px-5 pb-7 sm:px-7 lg:grid-cols-2 lg:gap-12">
        <div className="prose-text">
          <p>
            <strong>Social Insurance.</strong> {formatPercent(rules.socialInsurance.employeeRate)} of{' '}
            {formatEuro(result.socialInsuranceBase)}, which is your pay up to the {outcome.input.year} ceiling of{' '}
            {formatEuro(rules.socialInsurance.annualCeiling)}. That gives {formatEuro(result.socialInsurance, { cents: true })}.
          </p>
          <p>
            <strong>GESY.</strong> {formatPercent(rules.gesy.rate, 2)} of {formatEuro(result.gesyBase)}, up to a cap of{' '}
            {formatEuro(rules.gesy.annualCap)}. That gives {formatEuro(result.gesy, { cents: true })}.
          </p>
          <p>
            <strong>Income tax.</strong> We start from gross pay, take off what the law allows, and apply the bands to the rest.
          </p>
          {claimsIncomeTested && !result.withinFamilyIncomeLimit && (
            <Notice tone="warning">
              <p>
                Family income of {formatEuro(result.familyIncome)} is above the limit of {formatEuro(result.familyIncomeLimit)}, so
                child, housing and energy deductions are not applied.
              </p>
            </Notice>
          )}
          <p className="text-muted">
            We assume your pay is spread evenly over the year. Payroll works month by month, so a bonus can change single
            payslips. Benefits in kind and other income are not included.
          </p>
        </div>
        <table className="w-full self-start">
          <caption className="sr-only">From gross pay to income tax</caption>
          <tbody>
            {steps(outcome).map((step) => (
              <tr key={step.label} className={`border-t border-line first:border-0 ${step.strong ? 'font-bold' : ''}`}>
                <th scope="row" className="py-2.5 pr-4 text-left">
                  {step.label}
                </th>
                <td className="num py-2.5 text-right align-top">{step.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}

const HOUSEHOLD_TEXT = { single: 'Single', couple: 'Couple', singleParent: 'Single parent' } as const

function SalaryReport({ form, outcome, ruleIds }: { form: SalaryForm; outcome: SalaryOutcome; ruleIds: string[] }) {
  const { result, id } = outcome.shown
  return (
    <Report
      title="Your Cyprus salary summary"
      subtitle={`Tax year ${form.year}. Estimate for a full year of employment.`}
      sources={uniqueSources(ruleIds)}
      chart={<SplitBar name="Where your gross pay goes" segments={salarySegments(result)} />}
      sections={[
        {
          title: 'Result',
          rows: [
            { label: 'Gross pay', value: formatEuro(result.gross, { cents: true }) },
            { label: 'Social Insurance', value: formatMinus(result.socialInsurance, { cents: true }) },
            { label: 'GESY', value: formatMinus(result.gesy, { cents: true }) },
            { label: 'Income tax', value: formatMinus(result.incomeTax, { cents: true }) },
            { label: 'Estimated net income a year', value: formatEuro(result.net, { cents: true }), strong: true },
            { label: `Each of ${form.payments} payments`, value: formatEuro(result.netPerPayment, { cents: true }), strong: true },
            { label: 'Effective tax rate', value: formatPercent(result.effectiveTaxRate) },
            { label: 'Marginal tax rate', value: formatPercent(result.marginalTaxRate, 0) },
          ],
        },
        {
          title: 'Your assumptions',
          rows: [
            { label: 'Exemption used', value: id === 'none' ? 'None' : EXEMPTION_NAMES[id] },
            ...(outcome.best
              ? [{ label: 'Estimated benefit of the exemption a year', value: formatEuro(outcome.best.result.net - outcome.standard.net) }]
              : []),
            { label: 'Household', value: HOUSEHOLD_TEXT[form.household] },
            ...(form.household === 'single' ? [] : [{ label: 'Dependent children', value: String(outcome.input.children) }]),
            { label: 'Family income for the deduction limits', value: formatEuro(result.familyIncome) },
          ],
        },
        { title: 'From gross pay to income tax', rows: steps(outcome) },
        {
          title: 'Tax by band',
          rows: result.bands
            .filter((band) => band.income > 0)
            .map((band) => ({
              label: `${formatPercent(band.rate, 0)} on ${formatEuro(band.income)}`,
              value: formatEuro(band.tax, { cents: true }),
            })),
        },
      ]}
    />
  )
}

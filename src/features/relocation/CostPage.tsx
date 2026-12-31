import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { CalculationSummary } from '../../components/cards/CalculationSummary'
import { SplitBar } from '../../components/charts/Charts'
import { ExternalLink, Notice } from '../../components/feedback/Feedback'
import { NextSteps } from '../../components/feedback/NextSteps'
import { CurrencyInput, NumberInput } from '../../components/forms/AmountInputs'
import { EligibilityQuestion } from '../../components/forms/ChoiceInputs'
import { FormSection } from '../../components/forms/FormSection'
import { PrintButton, Report } from '../../components/layout/Report'
import { Block, ToolPage } from '../../components/layout/ToolPage'
import {
  BENCHMARKS,
  CITIES,
  CITY_NAMES,
  EXPENSE_IDS,
  EXPENSE_NAMES,
  QUALITY_LABEL,
  SCHOOL_FEES,
  type Benchmark,
  type City,
  type ExpenseId,
  type HomeType,
  type HouseholdSize,
} from '../../data/costOfLiving'
import { getSource, type SourceId } from '../../data/sources'
import { useSaved } from '../../hooks/useSaved'
import { atLeastZero, formatEuro, formatPercent } from '../../utils/money'
import { mergeStored, onStorageCleared, readStored } from '../../utils/storage'
import { evaluateSalary, restoreSalary, SALARY_KEY } from '../salary/model'
import { benchmarkCosts, calculateBudget, type LivingCosts } from './engine'

type CostKey = 'rent' | 'school' | ExpenseId

interface CostForm {
  city: City
  home: HomeType
  household: HouseholdSize
  schoolChildren: number | null
  /** Monthly net income typed here. null uses the salary calculator. */
  income: number | null
  secondIncome: number | null
  /** The person's own prices for the selected city. */
  own: Partial<Record<CostKey, number>>
}

const DEFAULTS: CostForm = {
  city: 'limassol',
  home: 'apartment',
  household: 'single',
  schoolChildren: 0,
  income: null,
  secondIncome: null,
  own: {},
}

const COST_KEYS: CostKey[] = ['rent', ...EXPENSE_IDS, 'school']

function restore(stored: unknown): CostForm {
  const { own: _own, ...simple } = DEFAULTS
  const form = mergeStored(simple, stored)
  const saved = (stored as { own?: Record<string, unknown> } | null)?.own ?? {}
  const own: CostForm['own'] = {}
  for (const key of COST_KEYS) {
    const value = saved[key]
    if (typeof value === 'number' && Number.isFinite(value) && value >= 0) own[key] = value
  }
  return {
    ...form,
    city: CITIES.includes(form.city) ? form.city : DEFAULTS.city,
    // Older versions saved a number of bedrooms here.
    home: form.home === 'house' ? 'house' : 'apartment',
    own,
  }
}

/** Monthly take-home pay from the salary calculator, read after the page has loaded. */
function useSavedSalary(): number | null {
  const [monthly, setMonthly] = useState<number | null>(null)
  useEffect(() => {
    const read = () => {
      const stored = readStored(SALARY_KEY)
      const outcome = stored === undefined ? null : evaluateSalary(restoreSalary(stored))
      setMonthly(outcome ? outcome.shown.result.netPerMonth : null)
    }
    read()
    return onStorageCleared(read)
  }, [])
  return monthly
}

const COLORS = { rent: 'var(--chart-tax)', other: 'var(--chart-gesy)', surplus: 'var(--chart-net)' }

export default function CostPage() {
  const [form, update, reset] = useSaved<CostForm>('cost', DEFAULTS, restore)
  const savedSalary = useSavedSalary()
  const choices = {
    home: form.home,
    household: form.household,
    schoolChildren: atLeastZero(form.schoolChildren),
  }
  const benchmark = benchmarkCosts(form.city, choices)
  const costs: LivingCosts = {
    rent: form.own.rent ?? benchmark.rent,
    school: form.own.school ?? benchmark.school,
    expenses: Object.fromEntries(
      EXPENSE_IDS.map((id) => [id, form.own[id] ?? benchmark.expenses[id]]),
    ) as LivingCosts['expenses'],
  }
  const mainIncome = form.income ?? savedSalary
  const income = atLeastZero(mainIncome) + atLeastZero(form.secondIncome)
  const budget = calculateBudget(income, costs)
  const city = CITY_NAMES[form.city]
  const changed = Object.keys(form.own).length > 0

  const setOwn = (key: CostKey, value: number | null) =>
    update((current) => {
      const own = { ...current.own }
      if (value === null) delete own[key]
      else own[key] = value
      return { ...current, own }
    })
  // A person's own prices belong to one city and one set of choices.
  const choose = (change: Partial<CostForm>) => update({ ...change, own: {} })

  const usedBenchmarks: [string, Benchmark][] = [
    ['Rent', BENCHMARKS.rent],
    ['Everyday spending', BENCHMARKS.spending],
    ...(form.household === 'family' ? [] : [['Scaling for your household', BENCHMARKS.scale] as [string, Benchmark]]),
    ['Electricity, water and internet', BENCHMARKS.utilities],
    ...(choices.schoolChildren > 0
      ? [
          [
            `Private school, based on ${SCHOOL_FEES[form.city].basis}`,
            { ...BENCHMARKS.school, source: SCHOOL_FEES[form.city].source },
          ] as [string, Benchmark],
        ]
      : []),
  ]
  const sourceIds = [...new Set(usedBenchmarks.map(([, b]) => b.source).filter((id): id is SourceId => id !== null))]

  return (
    <ToolPage
      title="Cyprus cost of living"
      lede="Pick a city and a home, and see what is left of your income each month."
      onReset={reset}
      mobileResult={
        income > 0
          ? { label: budget.surplus >= 0 ? 'Left each month' : 'Short each month', value: formatEuro(Math.abs(budget.surplus)) }
          : { label: `Monthly costs in ${city}`, value: formatEuro(budget.totalExpenses) }
      }
      form={
        <>
          <FormSection title="Your life in Cyprus">
            <EligibilityQuestion
              label="City"
              value={form.city}
              options={CITIES.map((id) => ({ value: id, label: CITY_NAMES[id] }))}
              onChange={(value) => choose({ city: value })}
            />
            <EligibilityQuestion
              label="Household"
              value={form.household}
              options={[
                { value: 'single', label: 'One person' },
                { value: 'couple', label: 'Couple' },
                { value: 'family', label: 'Family of four' },
              ]}
              onChange={(household) => choose({ household })}
            />
            <EligibilityQuestion
              label="Home"
              hint="Average asking rent for all sizes. Enter your own rent below if you know it."
              value={form.home}
              options={[
                { value: 'apartment', label: 'Apartment' },
                { value: 'house', label: 'House' },
              ]}
              onChange={(home) => choose({ home })}
            />
            <NumberInput
              label="Children in private or international school"
              hint="State schools are free."
              value={form.schoolChildren}
              onChange={(schoolChildren) => choose({ schoolChildren })}
              max={10}
            />
          </FormSection>
          <FormSection title="Your income">
            {savedSalary !== null && (
              <Notice>
                <p>
                  Your salary calculation gives <strong>{formatEuro(savedSalary)}</strong> a month after tax. We use it unless you enter
                  another amount.
                </p>
              </Notice>
            )}
            <CurrencyInput
              label="Take-home pay a month"
              hint={savedSalary === null ? undefined : 'Leave empty to use your salary calculation.'}
              value={form.income}
              onChange={(value) => update({ income: value })}
            />
            <CurrencyInput
              label="Second take-home income a month"
              value={form.secondIncome}
              onChange={(secondIncome) => update({ secondIncome })}
            />
            {savedSalary === null && (
              <p>
                Only know your gross pay?{' '}
                <Link className="link" to="/salary-optimizer">
                  Work out your net salary
                </Link>
              </p>
            )}
          </FormSection>
          <FormSection title="Change the prices" description={`Replace any ${city} estimate with what you really pay.`} collapsible>
            <div className="grid gap-6 sm:grid-cols-2">
              <CurrencyInput label="Rent a month" value={costs.rent} onChange={(value) => setOwn('rent', value)} />
              {EXPENSE_IDS.map((id) => (
                <CurrencyInput key={id} label={EXPENSE_NAMES[id]} value={costs.expenses[id]} onChange={(value) => setOwn(id, value)} />
              ))}
              {choices.schoolChildren > 0 && (
                <CurrencyInput label="School fees a month" value={costs.school} onChange={(value) => setOwn('school', value)} />
              )}
            </div>
            {changed && (
              <button type="button" className="btn btn-quiet" onClick={() => update({ own: {} })}>
                Use the estimates again
              </button>
            )}
          </FormSection>
        </>
      }
      result={
        <CalculationSummary
          title={income > 0 ? (budget.surplus >= 0 ? `Left each month in ${city}` : `Short each month in ${city}`) : `Monthly costs in ${city}`}
          headline={formatEuro(income > 0 ? Math.abs(budget.surplus) : budget.totalExpenses)}
          emptyMessage=""
          caption={
            income > 0 ? (
              <p>
                {formatEuro(Math.abs(budget.annualSurplus))} a year.{' '}
                {budget.rentShare !== null && `Rent takes ${formatPercent(budget.rentShare, 0)} of your income.`}
              </p>
            ) : (
              <p>Enter your income to see what is left.</p>
            )
          }
          chart={
            <SplitBar
              name="Your monthly budget"
              height={34}
              segments={[
                { label: 'Rent', value: budget.rent, color: COLORS.rent },
                { label: 'Other expenses', value: budget.otherExpenses, color: COLORS.other },
                { label: 'Left over', value: Math.max(0, budget.surplus), color: COLORS.surplus },
              ]}
            />
          }
          rows={[
            ...(income > 0 ? [{ label: 'Take-home income', value: formatEuro(income) }] : []),
            { label: 'Rent', value: formatEuro(costs.rent), color: COLORS.rent },
            ...EXPENSE_IDS.map((id) => ({ label: EXPENSE_NAMES[id], value: formatEuro(costs.expenses[id]) })),
            ...(costs.school > 0 ? [{ label: 'School fees', value: formatEuro(costs.school) }] : []),
            { label: 'Total costs', value: formatEuro(budget.totalExpenses), strong: true },
          ]}
        >
          <PrintButton onDeep />
        </CalculationSummary>
      }
    >
      <CityComparison form={form} income={income} />
      <Block title="Where these prices come from" intro="We label how solid each figure is. Change any of them if you know better.">
        <ul>
          {usedBenchmarks.map(([label, benchmarkInfo]) => (
            <li key={label} className="grid gap-1 border-t border-line py-4 sm:grid-cols-[1fr_2fr] sm:gap-8">
              <div>
                <h3 className="text-base">{label}</h3>
                <p className="text-sm text-muted">
                  {QUALITY_LABEL[benchmarkInfo.quality]}, {benchmarkInfo.collected}
                </p>
              </div>
              <div className="text-[0.95rem]">
                <p>{benchmarkInfo.limitation}</p>
                {benchmarkInfo.source && (
                  <p className="mt-1">
                    <ExternalLink href={getSource(benchmarkInfo.source).url}>{getSource(benchmarkInfo.source).publisher}</ExternalLink>
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      </Block>
      <NextSteps source="cost" />
      <Report
        title={`Your monthly budget in ${city}`}
        subtitle="Estimate based on average prices and your own entries."
        sources={sourceIds}
        sections={[
          {
            title: 'Budget a month',
            rows: [
              { label: 'Take-home income', value: formatEuro(income) },
              { label: 'Rent', value: formatEuro(costs.rent) },
              ...EXPENSE_IDS.map((id) => ({ label: EXPENSE_NAMES[id], value: formatEuro(costs.expenses[id]) })),
              ...(costs.school > 0 ? [{ label: 'School fees', value: formatEuro(costs.school) }] : []),
              { label: 'Total costs', value: formatEuro(budget.totalExpenses), strong: true },
              { label: budget.surplus >= 0 ? 'Left each month' : 'Short each month', value: formatEuro(Math.abs(budget.surplus)), strong: true },
              { label: budget.surplus >= 0 ? 'Left each year' : 'Short each year', value: formatEuro(Math.abs(budget.annualSurplus)), strong: true },
            ],
          },
          {
            title: 'About the prices',
            notes: usedBenchmarks.map(([label, b]) => `${label}: ${QUALITY_LABEL[b.quality].toLowerCase()}, ${b.collected}. ${b.limitation}`),
          },
        ]}
      />
    </ToolPage>
  )
}

function CityComparison({ form, income }: { form: CostForm; income: number }) {
  const rows = CITIES.map((city) => {
    const budget = calculateBudget(
      income,
      benchmarkCosts(city, { ...form, schoolChildren: atLeastZero(form.schoolChildren) }),
    )
    return { city, budget }
  }).sort((a, b) => a.budget.totalExpenses - b.budget.totalExpenses)
  const max = Math.max(income, ...rows.map((row) => row.budget.totalExpenses))
  const cheapest = rows[0]
  const dearest = rows[rows.length - 1]
  return (
    <Block
      title={
        cheapest && dearest
          ? `${CITY_NAMES[cheapest.city]} costs about ${formatEuro(dearest.budget.totalExpenses - cheapest.budget.totalExpenses)} a month less than ${CITY_NAMES[dearest.city]}`
          : 'Compare the cities'
      }
      intro="The same home and household in each city, using our estimates and not your own prices."
    >
      <div className="panel p-5 sm:p-7">
        <ul className="space-y-6">
          {rows.map(({ city, budget }) => (
            <li key={city}>
              <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-4">
                <span className={city === form.city ? 'font-bold' : 'font-medium'}>
                  {CITY_NAMES[city]}
                  {city === form.city && <span className="font-normal text-muted"> (your choice)</span>}
                </span>
                <span className="num text-muted">
                  {formatEuro(budget.totalExpenses)} costs
                  {income > 0 && (
                    <strong className={budget.surplus < 0 ? 'text-danger' : 'text-ink'}>
                      , {formatEuro(Math.abs(budget.surplus))} {budget.surplus < 0 ? 'short' : 'left'}
                    </strong>
                  )}
                </span>
              </div>
              <SplitBar
                name={CITY_NAMES[city]}
                max={max}
                height={20}
                segments={[
                  { label: 'Rent', value: budget.rent, color: COLORS.rent },
                  { label: 'Other expenses', value: budget.otherExpenses, color: COLORS.other },
                  { label: 'Left over', value: Math.max(0, budget.surplus), color: COLORS.surplus },
                ]}
              />
            </li>
          ))}
        </ul>
        <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
          {[
            ['Rent', COLORS.rent],
            ['Other expenses', COLORS.other],
            ...(income > 0 ? [['Left over', COLORS.surplus]] : []),
          ].map(([label, color]) => (
            <li key={label} className="flex items-center gap-2">
              <span aria-hidden className="size-2.5 rounded-[3px]" style={{ background: color }} />
              {label}
            </li>
          ))}
        </ul>
      </div>
    </Block>
  )
}

import { Lock } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { isValidPlanKey } from '../../../functions/_lib/planKey'
import { CalendarButton, DeadlineList } from '../../components/feedback/Deadlines'
import { CountedLink } from '../../components/feedback/NextSteps'
import { Notice, uniqueSources } from '../../components/feedback/Feedback'
import { CurrencyInput, NumberInput } from '../../components/forms/AmountInputs'
import { DateInput, EligibilityQuestion } from '../../components/forms/ChoiceInputs'
import { FormSection } from '../../components/forms/FormSection'
import { formatDate } from '../../components/layout/Footer'
import { PrintButton, Report } from '../../components/layout/Report'
import { BUSINESS, FEATURES, IS_PREVIEW_FILE } from '../../config/business'
import { CITIES, CITY_NAMES } from '../../data/costOfLiving'
import { DOMICILE } from '../../data/taxParameters'
import { useSaved } from '../../hooks/useSaved'
import { formatEuro } from '../../utils/money'
import { mergeStored, readStored, writeStored } from '../../utils/storage'
import NotFoundPage from '../content/NotFoundPage'
import { FOUNDER_KEY, restoreFounder } from '../founder/model'
import { restoreSalary, SALARY_KEY } from '../salary/model'
import { buildPlan, missingAnswers, PLAN_DEFAULTS, type Plan, type PlanForm } from './engine'

const PLAN_KEY = 'plan'
const UNLOCK_KEY = 'plan-key'

function restore(stored: unknown): PlanForm {
  const form = mergeStored(PLAN_DEFAULTS, stored)
  return {
    ...form,
    work: form.work === 'employee' ? 'employee' : 'founder',
    nationality: form.nationality === 'nonEu' ? 'nonEu' : 'eu',
    city: CITIES.includes(form.city) ? form.city : PLAN_DEFAULTS.city,
    household: ['single', 'couple', 'family'].includes(form.household) ? form.household : 'single',
  }
}

/** Uses answers from the free tools, so nobody types the same thing twice. */
function fromTools(): Partial<PlanForm> {
  const salary = readStored(SALARY_KEY)
  const founder = readStored(FOUNDER_KEY)
  const start: Partial<PlanForm> = {}
  if (salary !== undefined) {
    const s = restoreSalary(salary)
    Object.assign(start, {
      work: 'employee',
      pay: s.gross,
      children: s.children,
      household: s.household === 'single' ? 'single' : (s.children ?? 0) > 0 ? 'family' : 'couple',
      ...(s.newArrival
        ? { moveDate: s.startDate, yearsAway: s.yearsAway, priorWork: s.priorWork, abroadThreeYears: s.abroadThreeYears, formerResident: s.formerResident }
        : {}),
    })
  }
  if (founder !== undefined) {
    const f = restoreFounder(founder)
    Object.assign(start, { work: 'founder', profit: f.profit, origin: f.origin, yearsResident: f.yearsResident })
  }
  return start
}

/** Reads a purchase key from the address or from this browser, and checks its signature here. */
function useUnlocked() {
  const [state, setState] = useState<{ unlocked: boolean; key: string | null; refused: boolean }>({ unlocked: false, key: null, refused: false })
  useEffect(() => {
    const check = async () => {
      const fromLink = /^#key=([\w.-]+)$/.exec(window.location.hash)?.[1]
      const stored = readStored(UNLOCK_KEY)
      const key = fromLink ?? (typeof stored === 'string' ? stored : null)
      if (!key) return
      const valid = await isValidPlanKey(key, BUSINESS.plan.publicKey)
      if (valid) writeStored(UNLOCK_KEY, key)
      setState({ unlocked: valid, key: valid ? key : null, refused: !valid && Boolean(fromLink) })
    }
    void check()
  }, [])
  return [state, () => setState({ unlocked: true, key: null, refused: false })] as const
}

export default function PlanPage() {
  return FEATURES.plan ? <PlanTool /> : <NotFoundPage />
}

function PlanTool() {
  const [form, update] = useSaved<PlanForm>(PLAN_KEY, PLAN_DEFAULTS, restore)
  const [access, showSample] = useUnlocked()
  const plan = buildPlan(form)
  const missing = missingAnswers(form)

  useEffect(() => {
    if (readStored(PLAN_KEY) === undefined) update(fromTools())
  }, [update])

  return (
    <div className="wrap py-10 sm:py-14">
      <header className="max-w-3xl">
        <h1 className="text-4xl sm:text-5xl">Your Cyprus relocation plan</h1>
        <p className="mt-4 text-lg text-muted">
          Everything about your move in one document: what you keep, what is worth doing first, your dates, your papers and what to ask.
        </p>
      </header>
      {access.refused && (
        <div className="mt-6 max-w-3xl">
          <Notice tone="warning">
            <p>
              This link does not open a plan. Check that you copied all of it, or{' '}
              <a className="link" href="/checkout">
                use your order number
              </a>
              .
            </p>
          </Notice>
        </div>
      )}
      <div className="mt-9 grid items-start gap-10 lg:grid-cols-[22rem_minmax(0,1fr)] lg:gap-14">
        <form className="space-y-5" onSubmit={(event) => event.preventDefault()} noValidate>
          <PlanFields form={form} update={update} />
        </form>
        <div>
          {plan ? (
            <PlanView plan={plan} form={form} unlocked={access.unlocked} planKey={access.key} onSample={showSample} />
          ) : (
            <div className="border-t-2 border-navy pt-6">
              <h2 className="text-2xl">A few answers to go</h2>
              <ul className="mt-3 list-disc space-y-1 pl-5">
                {missing.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

const YES_NO = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
] as const

function PlanFields({ form, update }: { form: PlanForm; update: (change: Partial<PlanForm>) => void }) {
  return (
    <>
      <FormSection title="Your move">
        <EligibilityQuestion
          label="How will you earn?"
          value={form.work}
          options={[
            { value: 'founder', label: 'My own company' },
            { value: 'employee', label: 'A job' },
          ]}
          onChange={(work) => update({ work })}
        />
        <DateInput label="When do you move?" value={form.moveDate} min="2025-01-01" max="2035-12-31" onChange={(moveDate) => update({ moveDate })} />
        <EligibilityQuestion
          label="Your citizenship"
          value={form.nationality}
          options={[
            { value: 'eu', label: 'EU' },
            { value: 'nonEu', label: 'Non-EU' },
          ]}
          onChange={(nationality) => update({ nationality })}
        />
        <EligibilityQuestion
          label="Who is moving?"
          value={form.household}
          options={[
            { value: 'single', label: 'Just me' },
            { value: 'couple', label: 'A couple' },
            { value: 'family', label: 'A family' },
          ]}
          onChange={(household) => update({ household })}
        />
        {form.household === 'family' && (
          <NumberInput label="Dependent children" value={form.children} onChange={(children) => update({ children })} max={20} />
        )}
        <EligibilityQuestion
          label="City"
          value={form.city}
          options={CITIES.map((id) => ({ value: id, label: CITY_NAMES[id] }))}
          onChange={(city) => update({ city })}
        />
      </FormSection>
      {form.work === 'founder' ? (
        <FormSection title="Your company">
          <CurrencyInput label="Yearly profit before tax" value={form.profit} onChange={(profit) => update({ profit })} max={1_000_000_000} />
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
            value={form.yearsResident}
            onChange={(yearsResident) => update({ yearsResident })}
            max={DOMICILE.windowYears}
          />
        </FormSection>
      ) : (
        <FormSection title="Your job">
          <CurrencyInput label="Gross pay a year" value={form.pay} onChange={(pay) => update({ pay })} max={10_000_000} />
          <EligibilityQuestion
            label="How long were you not a Cyprus tax resident before the job?"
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
            value={form.abroadThreeYears}
            options={YES_NO}
            onChange={(abroadThreeYears) => update({ abroadThreeYears })}
          />
          <EligibilityQuestion
            label="Were you ever a Cyprus tax resident in the past?"
            value={form.formerResident}
            options={YES_NO}
            onChange={(formerResident) => update({ formerResident })}
          />
        </FormSection>
      )}
    </>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-12 first:mt-0">
      <h2 className="text-2xl">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  )
}

const worth = (value: number | null) => (value === null ? 'Depends on you' : `${formatEuro(value)} a year`)

function PlanView({
  plan,
  form,
  unlocked,
  planKey,
  onSample,
}: {
  plan: Plan
  form: PlanForm
  unlocked: boolean
  planKey: string | null
  onSample: () => void
}) {
  const [first, ...more] = plan.opportunities
  const max = Math.max(...plan.scenarios.map((scenario) => scenario.year), 1)
  return (
    <>
      <Section title={`What you could keep, ${plan.year}`}>
        <ul className="space-y-4">
          {plan.scenarios.map((scenario) => (
            <li key={scenario.name}>
              <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-4">
                <span className="font-medium">{scenario.name}</span>
                <span className="num">
                  <strong>{formatEuro(scenario.year)}</strong>
                  <span className="text-muted"> a year, {formatEuro(scenario.month)} a month</span>
                </span>
              </div>
              <div aria-hidden className="h-5 rounded-md bg-[var(--chart-net)]" style={{ width: `${(scenario.year / max) * 100}%` }} />
            </li>
          ))}
        </ul>
      </Section>

      {first && (
        <Section title="What is worth the most">
          <ol>
            {(unlocked ? plan.opportunities : [first]).map((item) => (
              <li key={item.id} className="grid gap-x-6 gap-y-1 border-t border-line py-4 sm:grid-cols-[9.5rem_1fr]">
                <span className="num font-bold text-navy">{worth(item.value)}</span>
                <div>
                  <h3 className="text-lg">{item.title}</h3>
                  <p className="mt-1 text-muted">{item.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </Section>
      )}

      {!unlocked && <Offer plan={plan} more={more.length} onSample={onSample} />}

      {unlocked && (
        <>
          <Section title="Your dates">
            <CalendarButton deadlines={plan.deadlines} />
            <DeadlineList deadlines={plan.deadlines} />
          </Section>
          <Section title="Papers to collect before you leave">
            <dl>
              {plan.documents.map((group) => (
                <div key={group.purpose} className="grid gap-x-6 gap-y-1 border-t border-line py-4 sm:grid-cols-[12rem_1fr]">
                  <dt className="font-bold">{group.purpose}</dt>
                  <dd>{paperList(group.items)}</dd>
                </div>
              ))}
            </dl>
          </Section>
          <Section title={`A month in ${plan.budget.city}`}>
            <dl className="max-w-xl">
              {budgetRows(plan).map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 border-t border-line py-3">
                  <dt>{label}</dt>
                  <dd className="num font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-2 max-w-2xl text-sm text-muted">
              Based on your best scenario, an average apartment and average spending. School fees are not included.
            </p>
            <h3 className="mt-6 text-lg">Left over in each city</h3>
            <dl className="mt-2 max-w-xl">
              {plan.cities.map((entry) => (
                <div key={entry.city} className="flex justify-between gap-4 border-t border-line py-2.5">
                  <dt>{entry.city}</dt>
                  <dd className="num font-semibold">{formatEuro(entry.left)} a month</dd>
                </div>
              ))}
            </dl>
          </Section>
          <Section title="Questions to ask your adviser">
            <ol className="max-w-3xl list-decimal space-y-2 pl-5">
              {plan.questions.map((question) => (
                <li key={question}>{question}</li>
              ))}
            </ol>
            {FEATURES.adviserRequests && (
              <CountedLink target="adviser" source="plan" className="btn btn-quiet mt-6">
                Ask an adviser
              </CountedLink>
            )}
          </Section>
          <Section title="What could change this plan">
            <ul className="max-w-3xl list-disc space-y-2 pl-5">
              {plan.cautions.map((caution) => (
                <li key={caution}>{caution}</li>
              ))}
            </ul>
          </Section>
          <div className="mt-12 space-y-6">
            <PrintButton label="Print or save my plan" />
            {planKey && (
              <div className="rounded-control bg-mist p-4">
                <label htmlFor="plan-link" className="font-semibold">
                  Your personal link
                </label>
                <p className="mb-2 text-sm text-muted">Save it to open your plan on another device. Your answers stay on this one.</p>
                <input
                  id="plan-link"
                  readOnly
                  className="control"
                  value={`${window.location.origin}/plan#key=${planKey}`}
                  onFocus={(event) => event.target.select()}
                />
              </div>
            )}
          </div>
          <PlanReport plan={plan} form={form} />
        </>
      )}
    </>
  )
}

/** "Passport, contract and proof of address" */
function paperList(items: string[]): string {
  const text = new Intl.ListFormat('en-GB', { type: 'conjunction' }).format(items)
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function budgetRows(plan: Plan): [string, string][] {
  const { budget } = plan
  return [
    ['Income after tax', formatEuro(budget.income)],
    ['Rent', formatEuro(budget.rent)],
    ['Other expenses', formatEuro(budget.otherExpenses)],
    [budget.surplus >= 0 ? 'Left over' : 'Short', formatEuro(Math.abs(budget.surplus))],
  ]
}

function Offer({ plan, more, onSample }: { plan: Plan; more: number; onSample: () => void }) {
  const parts = [
    ...(more > 0 ? [`${more} more ${more === 1 ? 'step' : 'steps'} ranked by what they are worth to you`] : []),
    `Your ${plan.deadlines.length} dates, ready for your calendar`,
    `Papers to collect, for ${plan.documents.length} different purposes`,
    `A monthly budget in ${plan.budget.city}, compared with three other cities`,
    `${plan.questions.length} questions to ask an adviser about your case`,
    'A clean version to print or save as a PDF',
  ]
  return (
    <section aria-labelledby="offer-title" className="on-deep mt-12 rounded-panel bg-deep p-6 text-white sm:p-9">
      <h2 id="offer-title" className="flex items-center gap-3 text-2xl">
        <Lock size={22} aria-hidden />
        The rest of your plan
      </h2>
      <ul className="mt-5 list-disc space-y-1.5 pl-5">
        {parts.map((part) => (
          <li key={part}>{part}</li>
        ))}
      </ul>
      {IS_PREVIEW_FILE ? (
        <button type="button" className="btn btn-light mt-7" onClick={onSample}>
          Show the full plan (sample, no payment)
        </button>
      ) : (
        <a href="/checkout" className="btn btn-light mt-7">
          Get the full plan for €{BUSINESS.plan.price}
        </a>
      )}
      <p className="mt-3 text-sm text-on-deep">
        One payment, no subscription. The plan updates when you change your answers. It is a set of estimates to prepare your move, and not
        tax or legal advice.
      </p>
    </section>
  )
}

function PlanReport({ plan, form }: { plan: Plan; form: PlanForm }) {
  return (
    <Report
      title="Your Cyprus relocation plan"
      subtitle={`${form.work === 'founder' ? 'Company owner' : 'Employee'}, moving to ${plan.budget.city}${form.moveDate ? ` on ${formatDate(form.moveDate)}` : ''}. Tax year ${plan.year}.`}
      sources={uniqueSources(
        form.work === 'founder'
          ? ['corporate-tax', 'sdc-dividends', 'gesy', 'non-dom', 'employer-costs', 'filing', 'residency-60']
          : ['pit-bands', 'si-rate', 'gesy', 'exemption-50', 'exemption-20', 'exemption-25', 'filing', 'residency-60'],
      )}
      sections={[
        {
          title: 'What you could keep a year',
          rows: plan.scenarios.map((scenario) => ({ label: scenario.name, value: `${formatEuro(scenario.year)} (${formatEuro(scenario.month)} a month)` })),
        },
        {
          title: 'What is worth the most',
          rows: plan.opportunities.map((item) => ({ label: `${item.title}. ${item.text}`, value: worth(item.value).replaceAll(' ', '\u00a0') })),
        },
        { title: 'Your dates', rows: plan.deadlines.map((entry) => ({ label: entry.title, value: formatDate(entry.date) })) },
        { title: 'Papers to collect', rows: plan.documents.map((group) => ({ label: group.purpose, value: paperList(group.items) })) },
        { title: `A month in ${plan.budget.city}`, rows: budgetRows(plan).map(([label, value]) => ({ label, value })) },
        { title: 'Left over a month in each city', rows: plan.cities.map((entry) => ({ label: entry.city, value: formatEuro(entry.left) })) },
        { title: 'Questions to ask your adviser', notes: plan.questions.map((question, index) => `${index + 1}. ${question}`) },
        { title: 'What could change this plan', notes: plan.cautions },
      ]}
    />
  )
}

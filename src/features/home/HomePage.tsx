import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { ProgressBar, SplitBar } from '../../components/charts/Charts'
import { NextSteps } from '../../components/feedback/NextSteps'
import { StatusTag } from '../../components/feedback/Feedback'
import { RangeSlider } from '../../components/forms/AmountInputs'
import { formatDate } from '../../components/layout/Footer'
import { PRIVACY_CLAIM } from '../../config/brand'
import { CITIES, CITY_NAMES, RENTS } from '../../data/costOfLiving'
import { deadlinesFor } from '../../data/deadlines'
import { LAST_VERIFIED } from '../../data/taxParameters'
import { getRule, TAX_RULES } from '../../data/taxRules'
import { formatEuro, formatPercent } from '../../utils/money'
import { calculateFounder, type Domicile, type FounderResult } from '../founder/engine'
import { calculateMix } from '../mix/engine'
import { countDays } from '../residency/engine'
import { calculateSalary, type SalaryResult } from '../salary/engine'
import { SALARY_DEFAULTS, toInput } from '../salary/model'
import { salarySegments } from '../salary/segments'

const salaryFor = (gross: number, exemption: 'none' | 'fifty' = 'none'): SalaryResult =>
  calculateSalary({ ...toInput({ ...SALARY_DEFAULTS, gross }), exemption })

const companyFor = (profit: number, domicile: Domicile = 'nonDom'): FounderResult =>
  calculateFounder(
    { year: 2027, profit, profitPeriod: 'from2026', dividends: null, bankInterest: 0, bondInterest: 0, rent: 0, otherIncome: 0 },
    domicile,
  )

const companySegments = (result: FounderResult) => [
  { label: 'You keep', value: result.netDividend, color: 'var(--chart-net)' },
  { label: 'Corporate tax', value: result.corporateTax, color: 'var(--chart-tax)' },
  { label: 'GESY', value: result.gesyOnDividends, color: 'var(--chart-gesy)' },
]

export default function HomePage() {
  return (
    <>
      <Hero />
      <Situations />
      <Tools />
      <div className="wrap pb-20 sm:pb-24">
        <NextSteps source="home" reason="Know your numbers. Then have the big ones checked." />
      </div>
      <Accuracy />
      <Privacy />
    </>
  )
}

function Hero() {
  const [who, setWho] = useState<'company' | 'job'>('company')
  const [profit, setProfit] = useState(150_000)
  const [gross, setGross] = useState(60_000)
  const company = companyFor(profit)
  const salary = salaryFor(gross)
  const isCompany = who === 'company'
  const total = isCompany ? profit : gross
  const segments = isCompany ? companySegments(company) : salarySegments(salary)
  return (
    <section className="on-deep bg-deep text-white">
      <div className="wrap grid items-end gap-12 pt-12 pb-12 sm:pt-20 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:pt-24 lg:pb-16">
        <div>
          <h1 className="text-[2.6rem] leading-[1.06] tracking-[-0.035em] sm:text-6xl">Know what you will keep in Cyprus</h1>
          <p className="mt-6 max-w-xl text-lg text-on-deep">
            For founders, employees and families who are moving or already here. Work out your tax, residency and costs, and see the rule and
            source behind every number.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to={isCompany ? '/non-dom-founder' : '/salary-optimizer'} className="btn btn-light">
              {isCompany ? 'Work out my company' : 'Work out my salary'}
            </Link>
            <a href="#situations" className="btn btn-ghost">
              Find my situation
            </a>
          </div>
        </div>
        <div>
          <fieldset>
            <legend className="sr-only">How do you earn?</legend>
            <div className="inline-flex rounded-control border border-[#7fa3c2] p-1">
              {(
                [
                  ['company', 'I own a company'],
                  ['job', 'I have a job'],
                ] as const
              ).map(([value, label]) => (
                <label
                  key={value}
                  className={`relative flex min-h-10 items-center rounded-md px-4 text-[0.95rem] has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#f2a33a] ${
                    who === value ? 'bg-white font-semibold text-deep' : 'text-white'
                  }`}
                >
                  <input
                    type="radio"
                    name="who"
                    checked={who === value}
                    onChange={() => setWho(value)}
                    className="absolute inset-0 cursor-pointer opacity-0"
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <p className="mt-6 text-on-deep">
            {isCompany ? 'From ' : 'On '}
            <span className="num font-semibold text-white">{formatEuro(total)}</span>
            {isCompany ? ' of company profit, you keep' : ' a year before tax, you take home'}
          </p>
          <p aria-live="polite" className="num mt-1 text-[3.25rem] leading-none font-bold tracking-[-0.045em] sm:text-7xl">
            {formatEuro(isCompany ? company.netDividend : salary.netPerMonth)}
            <span className="ml-2 text-xl font-semibold tracking-normal text-on-deep">{isCompany ? 'a year' : 'a month'}</span>
          </p>
          <div className="mt-5">
            {isCompany ? (
              <RangeSlider
                key="company"
                label="Yearly company profit"
                value={profit}
                min={20_000}
                max={500_000}
                step={5_000}
                valueText={`${formatEuro(profit)} a year`}
                onChange={setProfit}
              />
            ) : (
              <RangeSlider
                key="job"
                label="Yearly gross pay"
                value={gross}
                min={15_000}
                max={200_000}
                step={1_000}
                valueText={`${formatEuro(gross)} a year`}
                onChange={setGross}
              />
            )}
            <p className="text-sm text-on-deep">
              {isCompany
                ? 'Drag to try your profit. 2027 rules, non-dom resident, everything paid out as a dividend.'
                : 'Drag to try your salary. 2027 rules, no exemptions or family deductions.'}
            </p>
          </div>
        </div>
      </div>
      <dl className="wrap grid grid-cols-2 gap-x-6 gap-y-4 pb-5 sm:grid-cols-4">
        {segments.map((segment) => (
          <div key={segment.label}>
            <dt className="flex items-center gap-2 text-sm text-on-deep">
              <span aria-hidden className="size-2.5 rounded-[3px]" style={{ background: segment.color }} />
              {segment.label}
            </dt>
            <dd className="num text-lg font-bold">{formatPercent(total ? segment.value / total : 0)}</dd>
          </div>
        ))}
      </dl>
      <div className="[&_svg]:rounded-none">
        <SplitBar segments={segments} height={56} name={isCompany ? 'Where your profit goes' : 'Where your gross pay goes'} />
      </div>
    </section>
  )
}

const SITUATIONS: { title: string; text: string; links: [string, string][] }[] = [
  {
    title: 'I own a company, or plan to start one',
    text: 'See what reaches you after company tax, and whether to pay yourself a salary, a dividend or both.',
    links: [
      ['/non-dom-founder', 'Company and non-dom simulator'],
      ['/salary-or-dividend', 'Salary or dividend'],
      ['/examples/cyprus-company-150000-profit', 'Example: €150,000 profit'],
    ],
  },
  {
    title: 'I have a job offer',
    text: 'Check the take-home pay, and whether half of your salary could be free of income tax.',
    links: [
      ['/salary-optimizer', 'Net salary calculator'],
      ['/examples/cyprus-50-percent-exemption-55000-threshold', 'Why €55,000 matters'],
      ['/guides/expat-tax-exemptions', 'Who gets an exemption'],
    ],
  },
  {
    title: 'I can choose where to live',
    text: 'Find out how many days you need, and which other conditions you have to meet.',
    links: [
      ['/residency-counter', 'Tax residency day counter'],
      ['/guides/cyprus-60-day-rule', 'The 60-day rule'],
      ['/guides/cyprus-non-dom', 'Non-dom status'],
    ],
  },
  {
    title: 'I am moving with my family',
    text: 'Plan the budget, the papers and the dates before you book the flights.',
    links: [
      ['/cost-of-living', 'Cost of living by city'],
      ['/relocation-checklist', 'Checklist with your own dates'],
      ['/guides/moving-to-cyprus', 'What to do first'],
    ],
  },
]

function Situations() {
  return (
    <section id="situations" className="wrap pt-20 sm:pt-24">
      <h2 className="text-3xl sm:text-[2.6rem]">Start from your situation</h2>
      <ul className="mt-8">
        {SITUATIONS.map((entry) => (
          <li key={entry.title} className="grid gap-x-16 gap-y-3 border-t border-line py-7 lg:grid-cols-[1.25fr_1fr]">
            <div>
              <h3 className="text-xl sm:text-2xl">{entry.title}</h3>
              <p className="mt-1.5 max-w-xl text-muted">{entry.text}</p>
            </div>
            <ul>
              {entry.links.map(([to, label]) => (
                <li key={to}>
                  <Link to={to} className="link inline-block py-1.5">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Tools() {
  const standard = salaryFor(60_000)
  const exempt = salaryFor(60_000, 'fifty')
  const nonDom = companyFor(150_000)
  const domiciled = companyFor(150_000, 'domiciled')
  const mix = { year: 2027, profit: 150_000, domicile: 'nonDom' } as const
  const mixRows = [0, 24_000, 48_000].map((salary) => calculateMix(mix, salary))
  const year = countDays(
    [
      { id: 'a', arrival: '2027-02-08', departure: '2027-03-02' },
      { id: 'b', arrival: '2027-05-20', departure: '2027-06-14' },
      { id: 'c', arrival: '2027-09-25', departure: '2027-10-19' },
    ],
    2027,
  )
  const maxRent = Math.max(...CITIES.map((city) => RENTS[city].apartment))
  const dates = deadlinesFor({ moveDate: '2027-03-01', nationality: 'eu', work: 'founder' }).slice(0, 4)

  return (
    <section id="tools" className="wrap pt-14 pb-16 sm:pt-20 sm:pb-20">
      <h2 className="max-w-2xl text-3xl sm:text-[2.6rem]">Six free tools that answer one question each</h2>
      <div className="mt-10">
        <ToolRow
          to="/non-dom-founder"
          question="What is left of my company profit?"
          text="Follow the money from corporate tax to dividend to your own account, and see what non-dom status changes over ten years."
          action="Open the company simulator"
          note="Example: €150,000 profit, all paid out, 2027."
        >
          <Bars
            rows={[
              ['Non-dom resident', nonDom.netDividend],
              ['Domiciled resident', domiciled.netDividend],
            ]}
            max={150_000}
          />
        </ToolRow>

        <ToolRow
          to="/salary-or-dividend"
          question="Should I pay myself a salary?"
          text="A salary builds pension rights but costs contributions on both sides. Compare any mix before you talk to your accountant."
          action="Compare salary and dividend"
          note="Example: what a non-dom owner keeps from €150,000 of profit, 2027."
        >
          <Bars
            rows={mixRows.map((row) => [row.salary === 0 ? 'Dividends only' : `With a ${formatEuro(row.salary)} salary`, row.total])}
            max={150_000}
          />
        </ToolRow>

        <ToolRow
          to="/salary-optimizer"
          question="What will I really take home?"
          text="Your net salary after income tax, Social Insurance and GESY. Then a check of the 50%, 25% and 20% exemptions for new arrivals."
          action="Open the salary calculator"
          note="Example: €60,000 a year, one person, 2027. The exemption needs 15 tax years without Cyprus residency before the job."
        >
          <div className="space-y-5">
            {[
              { name: 'Standard taxation', result: standard },
              { name: 'With the 50% exemption, if you qualify', result: exempt },
            ].map(({ name, result }) => (
              <div key={name}>
                <div className="mb-1.5 flex flex-wrap justify-between gap-x-4">
                  <span className="font-medium">{name}</span>
                  <span className="num font-bold">{formatEuro(result.netPerMonth)} a month</span>
                </div>
                <SplitBar name={name} segments={salarySegments(result)} />
              </div>
            ))}
          </div>
        </ToolRow>

        <ToolRow
          to="/residency-counter"
          question="Am I a tax resident yet?"
          text="Add your trips. The counter applies the legal rules for travel days, then checks the other conditions as well."
          action="Open the day counter"
          note={`Example: three stays in 2027, ${year.total} days. That is enough days for the 60-day rule, but you also need a home and work or a company office in Cyprus, and no more than 183 days in another country.`}
        >
          <svg aria-hidden viewBox="0 0 365 40" preserveAspectRatio="none" className="h-14 w-full overflow-hidden rounded-md">
            {year.days.map((inside, day) => (
              <rect key={day} x={day} width="0.8" height="40" style={{ fill: inside ? 'var(--chart-net)' : 'var(--chart-track)' }} />
            ))}
          </svg>
          <div aria-hidden className="mt-1 flex justify-between text-sm text-muted">
            <span>January</span>
            <span>December</span>
          </div>
          <div className="mt-4 space-y-4">
            <ProgressBar label="Days for the 60-day rule, 1 of 4 conditions" value={year.total} goal={60} />
            <ProgressBar label="Days for the 183-day rule" value={year.total} goal={184} />
          </div>
        </ToolRow>

        <ToolRow
          to="/cost-of-living"
          question="Can I live well on that?"
          text="Set your income against rent, bills and school in four cities, and see what is left each month."
          action="Compare the cities"
          note="Average asking rent for apartments of all sizes on Bazaraki, January to August 2026."
        >
          <ul className="space-y-3">
            {CITIES.map((city) => (
              <li key={city} className="grid grid-cols-[5.5rem_1fr_4rem] items-center gap-3">
                <span className="font-medium">{CITY_NAMES[city]}</span>
                <span aria-hidden className="block h-5">
                  <span
                    className="block h-full rounded-md"
                    style={{ width: `${(RENTS[city].apartment / maxRent) * 100}%`, background: 'var(--chart-tax)' }}
                  />
                </span>
                <span className="num text-right font-bold">{formatEuro(RENTS[city].apartment)}</span>
              </li>
            ))}
          </ul>
        </ToolRow>

        <ToolRow
          to="/relocation-checklist"
          question="What do I have to do, and when?"
          text="A checklist that fits your citizenship, work and family. Add your moving day to get real dates for your calendar."
          action="Open the checklist"
          note="Example: an EU founder who moves on 1 March 2027."
        >
          <ol>
            {dates.map((entry) => (
              <li key={entry.id} className="grid gap-x-5 border-t border-line py-2.5 first:border-0 first:pt-0 sm:grid-cols-[10rem_1fr]">
                <span className="num font-bold text-navy">{formatDate(entry.date)}</span>
                <span>{entry.title}</span>
              </li>
            ))}
          </ol>
        </ToolRow>
      </div>
    </section>
  )
}

function Bars({ rows, max }: { rows: [string, number][]; max: number }) {
  return (
    <ul className="space-y-4">
      {rows.map(([label, value]) => (
        <li key={label}>
          <div className="mb-1 flex flex-wrap justify-between gap-x-4">
            <span className="font-medium">{label}</span>
            <span className="num font-bold">{formatEuro(value)} a year</span>
          </div>
          <div aria-hidden className="h-5 rounded-md bg-[var(--chart-track)]">
            <div className="h-full rounded-md bg-[var(--chart-net)]" style={{ width: `${(value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

function ToolRow({
  to,
  question,
  text,
  action,
  note,
  children,
}: {
  to: string
  question: string
  text: string
  action: string
  note: string
  children: ReactNode
}) {
  return (
    <article className="grid gap-8 border-t border-line py-10 sm:py-12 lg:grid-cols-[1fr_1.15fr] lg:gap-20">
      <div>
        <h3 className="text-2xl tracking-tight sm:text-[1.75rem]">{question}</h3>
        <p className="mt-3 max-w-md text-muted">{text}</p>
        <Link to={to} className="btn btn-primary mt-6">
          {action}
        </Link>
      </div>
      <div>
        {children}
        <p className="mt-4 text-sm text-muted">{note}</p>
      </div>
    </article>
  )
}

function Accuracy() {
  const shown = ['pit-bands', 'si-ceiling-2027', 'exemption-50', 'sdc-dividends', 'residency-60', 'energy'].map(getRule)
  return (
    <section className="wrap py-20 sm:py-24">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.7fr] lg:gap-16">
        <div>
          <h2 className="text-3xl sm:text-[2.6rem]">Every rule shows its source</h2>
          <p className="mt-5 text-muted">
            We checked {TAX_RULES.length} rules against the law, government notices and professional publications. Each one carries a
            status, so you can see what is settled and what is not.
          </p>
          <p className="mt-3 text-muted">Last checked on {formatDate(LAST_VERIFIED)}.</p>
          <Link to="/methodology" className="btn btn-quiet mt-6">
            Read all rules and sources
          </Link>
        </div>
        <ul>
          {shown.map((rule) => (
            <li key={rule.id} className="border-t border-line py-4 last:border-b">
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
                <h3 className="text-base">{rule.title}</h3>
                <StatusTag status={rule.status} />
              </div>
              <p className="num mt-1 text-[0.95rem] text-muted">{rule.value}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function Privacy() {
  return (
    <section className="wrap pb-20 sm:pb-24">
      <div className="rounded-panel bg-navy px-6 py-10 text-white sm:px-12 sm:py-14">
        <h2 className="max-w-3xl text-2xl leading-snug sm:text-[2rem]">{PRIVACY_CLAIM}</h2>
        <p className="mt-4 max-w-2xl text-[#dbe8f3]">
          The calculator pages carry a security policy that blocks scripts and forms from sending anything, so your browser enforces this too.
        </p>
        <Link to="/privacy" className="btn btn-light mt-7">
          See what is saved and erase it
        </Link>
      </div>
    </section>
  )
}

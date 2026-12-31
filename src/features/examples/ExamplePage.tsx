import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { SplitBar } from '../../components/charts/Charts'
import { RulesUsed } from '../../components/feedback/Feedback'
import { NextSteps } from '../../components/feedback/NextSteps'
import { DISCLAIMER } from '../../config/brand'
import { CITIES, CITY_NAMES, RENTS } from '../../data/costOfLiving'
import { EXAMPLES, findExample, type Example } from '../../data/examples'
import { EXEMPTIONS, FAMILY_DEDUCTIONS, TAX_PARAMETERS } from '../../data/taxParameters'
import { formatEuro, formatPercent } from '../../utils/money'
import NotFoundPage from '../content/NotFoundPage'
import { calculateFounder, projectTenYears, type FounderInput } from '../founder/engine'
import { calculateMix, employerContributions } from '../mix/engine'
import { MixTable } from '../mix/MixPage'
import { calculateSalary, type ExemptionId } from '../salary/engine'
import { SALARY_DEFAULTS, toInput, type SalaryForm } from '../salary/model'
import { salarySegments } from '../salary/segments'

const YEAR = 2027

const pay = (gross: number, exemption: ExemptionId | 'none' = 'none', change: Partial<SalaryForm> = {}) =>
  calculateSalary({ ...toInput({ ...SALARY_DEFAULTS, year: YEAR, gross, ...change }), exemption })

export default function ExamplePage() {
  const example = findExample(useParams()['slug'])
  if (!example) return <NotFoundPage />
  const related = EXAMPLES.filter((entry) => entry.slug !== example.slug && (entry.kind === example.kind || example.kind === 'threshold'))
    .sort((a, b) => Math.abs(a.amount - example.amount) - Math.abs(b.amount - example.amount))
    .slice(0, 4)
  return (
    <div className="wrap py-10 sm:py-14">
      <nav aria-label="Breadcrumb" className="text-[0.95rem]">
        <Link to="/examples" className="link">
          All worked examples
        </Link>
      </nav>
      <article className="mt-6">
        <h1 className="max-w-4xl text-4xl sm:text-5xl">{example.title}</h1>
        {example.kind === 'salary' && <SalaryExample gross={example.amount} />}
        {example.kind === 'company' && <CompanyExample profit={example.amount} />}
        {example.kind === 'threshold' && <ThresholdExample />}
      </article>
      <section className="mt-14">
        <h2 className="text-2xl">Close to this</h2>
        <ExampleList examples={related} />
      </section>
      <p className="mt-10 max-w-4xl text-sm text-muted">{DISCLAIMER}</p>
    </div>
  )
}

export function ExampleList({ examples }: { examples: readonly Example[] }) {
  return (
    <ul className="mt-4 grid gap-x-14 md:grid-cols-2">
      {examples.map((entry) => (
        <li key={entry.slug} className="border-t border-line">
          <Link to={`/examples/${entry.slug}`} className="block py-3.5 font-semibold text-navy hover:underline">
            {entry.title}
          </Link>
        </li>
      ))}
    </ul>
  )
}

function Answer({ children }: { children: ReactNode }) {
  return <p className="mt-6 max-w-3xl text-xl leading-relaxed font-medium">{children}</p>
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="text-2xl">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  )
}

function Table({ caption, columns, rows }: { caption: string; columns: string[]; rows: (string | number)[][] }) {
  return (
    <div className="panel overflow-x-auto px-5 py-2 sm:px-7" role="region" aria-label={caption} tabIndex={0}>
      <table className="w-full">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="align-bottom text-sm text-muted">
            {columns.map((column, index) => (
              <th key={column} scope="col" className={`py-3 font-medium ${index === 0 ? 'pr-4 text-left' : 'pl-3 text-right'}`}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, ...values]) => (
            <tr key={label} className="border-t border-line">
              <th scope="row" className="py-3 pr-4 text-left font-medium">
                {label}
              </th>
              {values.map((value, index) => (
                <td key={columns[index + 1]} className="num py-3 pl-3 text-right">
                  {typeof value === 'number' ? formatEuro(value) : value}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function SalaryExample({ gross }: { gross: number }) {
  const standard = pay(gross)
  const fifty = gross > EXEMPTIONS.fifty.minimumPay ? pay(gross, 'fifty') : null
  const twenty = pay(gross, 'twenty')
  const raise = pay(gross + 10_000)
  const rules = TAX_PARAMETERS[YEAR]
  const family = pay(gross, 'none', { household: 'couple', children: 2 })
  const familyGain = family.net - standard.net
  const ceiling = rules.socialInsurance.annualCeiling
  return (
    <>
      <Answer>
        You take home about {formatEuro(standard.netPerMonth)} a month in {YEAR}, or {formatEuro(standard.net)} a year. That is{' '}
        {formatPercent(standard.net / gross, 0)} of your gross pay.
        {fifty && ` With the 50% exemption for new arrivals it is ${formatEuro(fifty.netPerMonth)} a month.`}
      </Answer>
      <div className="mt-8 max-w-4xl space-y-5">
        {[
          { name: 'Standard taxation', result: standard },
          ...(fifty ? [{ name: 'With the 50% exemption', result: fifty }] : []),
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
      <Link to="/salary-optimizer" className="btn btn-primary mt-8">
        Use my own salary
      </Link>

      <Part title="Where the money goes">
        <Table
          caption={`Deductions from a salary of ${formatEuro(gross)}`}
          columns={['A year', 'Standard', '20% exemption', ...(fifty ? ['50% exemption'] : [])]}
          rows={[
            ['Income tax', standard.incomeTax, twenty.incomeTax, ...(fifty ? [fifty.incomeTax] : [])],
            ['Social Insurance', standard.socialInsurance, twenty.socialInsurance, ...(fifty ? [fifty.socialInsurance] : [])],
            ['GESY', standard.gesy, twenty.gesy, ...(fifty ? [fifty.gesy] : [])],
            ['Take-home pay', standard.net, twenty.net, ...(fifty ? [fifty.net] : [])],
            ['Each of 13 salaries', standard.net / 13, twenty.net / 13, ...(fifty ? [fifty.net / 13] : [])],
          ]}
        />
        <p className="mt-4 max-w-3xl text-muted">
          {fifty
            ? `The 50% exemption is for people who were not tax resident in Cyprus for the ${EXEMPTIONS.fifty.nonResidentYears} tax years before the job. The 20% exemption needs three years of work abroad just before, and starts the year after you begin.`
            : `This pay is not above €55,000, so the 50% exemption does not apply. The 20% exemption needs three years of work abroad just before the job, and starts the year after you begin.`}{' '}
          <Link to="/guides/expat-tax-exemptions" className="link">
            Read who qualifies
          </Link>
          .
        </p>
      </Part>

      <Part title="What is left after rent">
        <Table
          caption="Take-home pay after average rent by city"
          columns={['City', 'Average apartment rent', 'Left a month']}
          rows={CITIES.map((city) => [CITY_NAMES[city], RENTS[city].apartment, standard.netPerMonth - RENTS[city].apartment])}
        />
        <p className="mt-4 max-w-3xl text-muted">
          Average asking rents on Bazaraki, January to August 2026, for apartments of all sizes.{' '}
          <Link to="/cost-of-living" className="link">
            Add your other costs
          </Link>
          .
        </p>
      </Part>

      <Part title="Good to know at this level">
        <ul className="max-w-3xl list-disc space-y-2 pl-5">
          <li>
            A raise of €10,000 adds {formatEuro(raise.net - standard.net)} a year to your take-home pay, because your top tax rate is{' '}
            {formatPercent(raise.marginalTaxRate, 0)}.
          </li>
          <li>
            {gross > ceiling
              ? `Social Insurance stops at ${formatEuro(ceiling)}, so you pay none on ${formatEuro(gross - ceiling)} of your salary.`
              : `Social Insurance applies to all of your pay, because the ${YEAR} ceiling is ${formatEuro(ceiling)}.`}
          </li>
          <li>
            {gross > FAMILY_DEDUCTIONS.incomeLimits.single
              ? `A single person at this level cannot use the rent deduction, because the income limit is ${formatEuro(FAMILY_DEDUCTIONS.incomeLimits.single)}.`
              : `A single person at this level can deduct up to ${formatEuro(FAMILY_DEDUCTIONS.housingMax)} of rent, if it is paid electronically.`}
          </li>
          <li>
            {familyGain > 0
              ? `With two children and a partner without income, the child deduction adds about ${formatEuro(familyGain)} a year.`
              : gross > FAMILY_DEDUCTIONS.incomeLimits.familyUpToTwoChildren
                ? `Families with up to two children lose the child deduction above ${formatEuro(FAMILY_DEDUCTIONS.incomeLimits.familyUpToTwoChildren)} of family income.`
                : 'The child deduction makes no difference here, because you already pay no income tax.'}
          </li>
          <li>Your employer pays about {formatEuro(employerContributions(gross, YEAR))} a year on top of your salary.</li>
        </ul>
      </Part>
      <div className="mt-14 space-y-14">
        <NextSteps source="example" />
        <RulesUsed ids={['pit-bands', 'si-rate', 'si-ceiling-2027', 'gesy', 'exemption-50', 'exemption-20', 'family-income-limits']} />
      </div>
    </>
  )
}

function CompanyExample({ profit }: { profit: number }) {
  const input: FounderInput = {
    year: YEAR,
    profit,
    profitPeriod: 'from2026',
    dividends: null,
    bankInterest: 0,
    bondInterest: 0,
    rent: 0,
    otherIncome: 0,
  }
  const nonDom = calculateFounder(input, 'nonDom')
  const domiciled = calculateFounder(input, 'domiciled')
  const options = { profitGrowth: 0, yearsAlreadyResident: 0 }
  const tenYears = (projectTenYears(input, 'nonDom', options)[9]?.cumulative ?? 0) - (projectTenYears(input, 'domiciled', options)[9]?.cumulative ?? 0)
  const mix = { year: YEAR, profit, domicile: 'nonDom' } as const
  const salary = calculateMix(mix, 24_000)
  const cost = nonDom.totalRetained - salary.total
  return (
    <>
      <Answer>
        A non-dom resident who pays out everything keeps about {formatEuro(nonDom.netDividend)}, or{' '}
        {formatPercent(nonDom.netDividend / profit)} of the profit. A domiciled resident keeps {formatEuro(domiciled.netDividend)}.
      </Answer>
      <Link to="/non-dom-founder" className="btn btn-primary mt-8">
        Use my own profit
      </Link>
      <Part title="From profit to your account">
        <Table
          caption={`Taxes on a company profit of ${formatEuro(profit)}`}
          columns={['A year', 'Non-dom', 'Domiciled']}
          rows={[
            ['Company profit', profit, profit],
            ['Corporate tax at 15%', nonDom.corporateTax, domiciled.corporateTax],
            ['Special Defence Contribution at 5%', nonDom.sdc, domiciled.sdc],
            ['GESY at 2.65%', nonDom.gesy, domiciled.gesy],
            ['You keep', nonDom.netDividend, domiciled.netDividend],
          ]}
        />
        <p className="mt-4 max-w-3xl text-muted">
          {nonDom.gesyCapReached
            ? 'The dividend is above the €180,000 yearly cap, so GESY stops growing at €4,770.'
            : 'The whole dividend is below the €180,000 yearly cap, so GESY applies to all of it.'}{' '}
          Over ten years at the same profit, non-dom status is worth about {formatEuro(tenYears)}.
        </p>
      </Part>
      <Part title="If you also pay yourself a salary">
        <MixTable input={mix} />
        <p className="mt-4 max-w-3xl text-muted">
          A salary of €24,000 costs a non-dom owner about {formatEuro(cost)} a year in cash, because Social Insurance is due on both
          sides. In return it builds pension and benefit rights.{' '}
          <Link to="/salary-or-dividend" className="link">
            Try another salary
          </Link>
          .
        </p>
      </Part>
      <Part title="What this leaves out">
        <ul className="max-w-3xl list-disc space-y-2 pl-5">
          <li>Accounting, audit and company running costs, which weigh more on small profits.</li>
          <li>Tax in the country you leave. Some countries charge an exit tax or keep taxing you for a time.</li>
          <li>Special regimes, losses and VAT.</li>
        </ul>
      </Part>
      <div className="mt-14 space-y-14">
        <NextSteps source="example" reason={`About ${formatEuro(nonDom.totalRetained - domiciled.totalRetained)} a year depends on your domicile status.`} />
        <RulesUsed ids={['corporate-tax', 'sdc-dividends', 'gesy', 'non-dom', 'employer-costs']} />
      </div>
    </>
  )
}

/** The lowest standard salary that leaves as much as the exemption does just above the threshold. */
export function equalWithoutExemption(): number {
  const target = pay(EXEMPTIONS.fifty.minimumPay + 1, 'fifty').net
  let gross = EXEMPTIONS.fifty.minimumPay
  while (pay(gross).net < target) gross += 100
  return gross
}

function ThresholdExample() {
  const limit = EXEMPTIONS.fifty.minimumPay
  const below = pay(limit)
  const above = pay(limit + 1, 'fifty')
  const jump = above.net - below.net
  const equal = equalWithoutExemption()
  const levels = [50_000, 53_000, 55_000, 55_001, 58_000, 65_000]
  return (
    <>
      <Answer>
        Yes, if you qualify. One euro above {formatEuro(limit)} leaves you about {formatEuro(jump)} more a year, because half of your
        salary becomes free of income tax.
      </Answer>
      <Link to="/salary-optimizer" className="btn btn-primary mt-8">
        Check if I qualify
      </Link>
      <Part title="Take-home pay around the threshold">
        <Table
          caption="Take-home pay below and above the €55,000 threshold"
          columns={['Gross pay a year', 'Exemption', 'Take-home a month', 'Take-home a year']}
          rows={levels.map((gross) => {
            const result = pay(gross, gross > limit ? 'fifty' : 'none')
            return [formatEuro(gross), gross > limit ? '50%' : 'None', result.netPerMonth, result.net]
          })}
        />
        <p className="mt-4 max-w-3xl text-muted">
          Without the exemption, you would need about {formatEuro(equal)} a year to take home the same as someone who earns just over{' '}
          {formatEuro(limit)} with it.
        </p>
      </Part>
      <Part title="Before you negotiate">
        <ul className="max-w-3xl list-disc space-y-2 pl-5">
          <li>You must not have been a Cyprus tax resident for the {EXEMPTIONS.fifty.nonResidentYears} tax years before the job.</li>
          <li>You must not have been employed in Cyprus during those years.</li>
          <li>Pay must be above the threshold in the first or second year, and in every year you claim.</li>
          <li>A year in which pay drops to {formatEuro(limit)} or less is taxed in the normal way.</li>
          <li>If you start during the year, ask how the threshold applies to that first part year. Our sources do not settle it.</li>
          <li>The exemption can last for up to {EXEMPTIONS.fifty.durationYears} tax years.</li>
        </ul>
      </Part>
      <div className="mt-14 space-y-14">
        <NextSteps source="example" reason={`Crossing the threshold is worth about ${formatEuro(jump)} a year. Check that you qualify first.`} />
        <RulesUsed ids={['exemption-50', 'pit-bands', 'contributions-cap']} />
      </div>
    </>
  )
}

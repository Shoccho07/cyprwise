/** Worked examples. Only the addresses and titles live here. Every figure is calculated on the page. */
export type Example =
  | { kind: 'salary'; slug: string; amount: number; title: string; description: string }
  | { kind: 'company'; slug: string; amount: number; title: string; description: string }
  | { kind: 'threshold'; slug: string; amount: number; title: string; description: string }

const eur = (amount: number) => `€${amount.toLocaleString('en-GB')}`

const SALARIES = [30_000, 40_000, 50_000, 60_000, 70_000, 80_000, 100_000, 120_000, 150_000, 200_000]
const PROFITS = [50_000, 100_000, 150_000, 250_000, 500_000]

export const EXAMPLES: readonly Example[] = [
  {
    kind: 'threshold',
    slug: 'cyprus-50-percent-exemption-55000-threshold',
    amount: 55_000,
    title: 'Is it worth asking for more than €55,000 in Cyprus?',
    description: 'What happens to your take-home pay when your salary passes the €55,000 threshold of the 50% tax exemption.',
  },
  ...PROFITS.map(
    (amount): Example => ({
      kind: 'company',
      slug: `cyprus-company-${amount}-profit`,
      amount,
      title: `${eur(amount)} company profit in Cyprus: what you keep`,
      description: `Corporate tax, dividends, GESY and salary options on ${eur(amount)} of profit, as a non-dom and as a domiciled resident.`,
    }),
  ),
  ...SALARIES.map(
    (amount): Example => ({
      kind: 'salary',
      slug: `cyprus-salary-${amount}-after-tax`,
      amount,
      title: `${eur(amount)} salary in Cyprus after tax`,
      description: `Monthly take-home pay on ${eur(amount)} a year in Cyprus, with and without the exemptions for new arrivals, and what is left after rent.`,
    }),
  ),
]

export const findExample = (slug: string | undefined) => EXAMPLES.find((example) => example.slug === slug)

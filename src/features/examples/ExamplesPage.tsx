import { EXAMPLES } from '../../data/examples'
import { ExampleList } from './ExamplePage'

const GROUPS = [
  { kind: 'company', title: 'Company owners' },
  { kind: 'threshold', title: 'Negotiating a salary' },
  { kind: 'salary', title: 'Employees' },
] as const

export default function ExamplesPage() {
  return (
    <div className="wrap py-10 sm:py-14">
      <h1 className="text-4xl sm:text-5xl">Worked examples</h1>
      <p className="mt-4 max-w-2xl text-lg text-muted">
        Real figures under the 2027 rules. Find the amount closest to yours, then change it in the calculator.
      </p>
      {GROUPS.map((group) => (
        <section key={group.kind} className="mt-12">
          <h2 className="text-2xl">{group.title}</h2>
          <ExampleList examples={EXAMPLES.filter((entry) => entry.kind === group.kind)} />
        </section>
      ))}
    </div>
  )
}

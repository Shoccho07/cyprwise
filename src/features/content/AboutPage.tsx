import { Link } from 'react-router'
import { DISCLAIMER } from '../../config/brand'
import { FEATURES } from '../../config/business'

export default function AboutPage() {
  return (
    <div className="wrap py-10 sm:py-14">
      <div className="max-w-[46rem]">
        <h1 className="text-4xl sm:text-5xl">About Cyprwise</h1>
        <p className="mt-5 text-xl leading-relaxed">
          Cyprwise helps people understand what living, working or running a business in Cyprus means for their money. The name joins
          Cyprus and wise.
        </p>
        <div className="prose-text mt-10 text-[1.05rem]">
          <h2 className="text-2xl">What it is for</h2>
          <p>
            A plain calculator gives you a number. We want you to understand it: where it comes from, what could change it and what is
            still uncertain. You should be able to use every tool without knowing any tax law.
          </p>
          <h2 className="pt-5 text-2xl">What it does not cover</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>Self-employment and partnerships, which have their own contribution rates and minimums</li>
            <li>Capital gains, crypto-assets, pensions from abroad and stock options</li>
            <li>VAT, the intellectual property regime and corporate group structures</li>
            <li>Tax rules of any country other than Cyprus</li>
          </ul>
          <h2 className="pt-5 text-2xl">How it stays free</h2>
          {FEATURES.adviserRequests || FEATURES.plan ? (
            <p>
              The calculators, guides and examples are free.
              {FEATURES.adviserRequests && ' If you ask for an adviser, the firms you choose pay us a fixed fee for the request.'}
              {FEATURES.plan && ' You can also buy a relocation plan that puts your results in one document.'} We show no ads, and nobody can
              pay to change a figure, a guide or a source.
            </p>
          ) : (
            <p>
              There are no ads, paid placements or partners on this site today. If that changes, we will say who pays us and how, next to
              the place where it matters.
            </p>
          )}
          <h2 className="pt-5 text-2xl">Please read this</h2>
          <p>{DISCLAIMER}</p>
          <p>
            You can read every rule and source on the{' '}
            <Link to="/methodology" className="link">
              rules and sources page
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  )
}

import { Link } from 'react-router'
import { GUIDES } from '../../data/guides'

export default function GuidesPage() {
  return (
    <div className="wrap py-10 sm:py-14">
      <h1 className="text-4xl sm:text-5xl">Tax guides</h1>
      <p className="mt-4 max-w-2xl text-lg text-muted">
        Short answers first, then the detail. Each guide lists the rules and sources behind it.
      </p>
      <ul className="mt-10 grid gap-x-14 md:grid-cols-2">
        {GUIDES.map((guide) => (
          <li key={guide.slug} className="border-t border-line py-7">
            <h2 className="text-xl">
              <Link to={`/guides/${guide.slug}`} className="text-navy hover:underline">
                {guide.title}
              </Link>
            </h2>
            <p className="mt-2 text-muted">{guide.description}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}

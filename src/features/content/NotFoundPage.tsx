import { Link } from 'react-router'
import { NAV_ITEMS } from '../../components/navigation/Header'

export default function NotFoundPage() {
  return (
    <div className="wrap max-w-3xl py-20">
      <h1 className="text-4xl sm:text-5xl">This page does not exist</h1>
      <p className="mt-4 text-lg text-muted">The address may be old or mistyped. These pages are a good place to continue.</p>
      <ul className="mt-8">
        {NAV_ITEMS.map((item) => (
          <li key={item.to} className="border-t border-line">
            <Link to={item.to} className="block py-3.5 text-lg font-semibold text-navy hover:underline">
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

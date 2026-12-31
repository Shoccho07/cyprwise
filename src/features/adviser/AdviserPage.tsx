import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ExternalLink, Notice } from '../../components/feedback/Feedback'
import { BUSINESS, FEATURES, IS_PREVIEW_FILE, listedAdvisers, type Topic } from '../../config/business'
import NotFoundPage from '../content/NotFoundPage'
import { savedFigures } from './figures'

const TOPICS: { value: Topic; label: string }[] = [
  { value: 'company', label: 'Company and dividends' },
  { value: 'personal', label: 'Personal tax and residency' },
  { value: 'relocation', label: 'Relocation and permits' },
]
const TIMINGS = [
  { value: 'now', label: 'As soon as possible' },
  { value: 'three-months', label: 'Within three months' },
  { value: 'later', label: 'Later' },
  { value: 'already-here', label: 'I already live in Cyprus' },
]
const TOPIC_FOR: Record<string, Topic> = {
  founder: 'company',
  mix: 'company',
  cost: 'relocation',
  checklist: 'relocation',
}
const ERRORS: Record<string, string> = {
  invalid: 'Your request was not sent. Fill in the form again and check your email address.',
  unavailable: 'Your request could not be delivered just now, and nothing was saved. Try again later, or write to us.',
}

export default function AdviserPage() {
  return FEATURES.adviserRequests ? <AdviserForm /> : <NotFoundPage />
}

function AdviserForm() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [topic, setTopic] = useState<Topic>('company')
  const [figures, setFigures] = useState<string[]>([])
  const [source, setSource] = useState('direct')
  const [failure, setFailure] = useState<string | undefined>()
  const [chosen, setChosen] = useState<string[]>([])
  const [noAdviser, setNoAdviser] = useState(false)
  const advisers = listedAdvisers(BUSINESS).filter((adviser) => adviser.topics.includes(topic))

  // Runs after the first render, because the pre-built page knows nothing about the visitor.
  useEffect(() => {
    const from = params.get('from') ?? 'direct'
    setSource(from)
    setTopic(TOPIC_FOR[from] ?? (from === 'direct' || from === 'home' || from === 'example' ? 'company' : 'personal'))
    setFailure(ERRORS[params.get('error') ?? ''])
    setFigures(savedFigures())
  }, [params])

  const submit = (event: FormEvent<HTMLFormElement>) => {
    const picked = chosen.filter((id) => advisers.some((adviser) => adviser.id === id))
    if (picked.length === 0) {
      event.preventDefault()
      setNoAdviser(true)
      document.getElementById('advisers')?.scrollIntoView({ block: 'center' })
      return
    }
    if (IS_PREVIEW_FILE) {
      event.preventDefault()
      void navigate('/request-sent')
    }
  }

  return (
    <div className="wrap py-10 sm:py-14">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-20">
        <div className="max-w-2xl">
          <h1 className="text-4xl sm:text-5xl">Ask a licensed adviser</h1>
          <p className="mt-4 text-lg text-muted">
            Say what you need, choose who receives it, and decide which figures to add. The adviser replies to you by email.
          </p>
          {failure && (
            <div className="mt-6" role="alert">
              <Notice tone="warning">
                <p>
                  {failure} <a className="link" href={`mailto:${BUSINESS.contactEmail}`}>{BUSINESS.contactEmail}</a>
                </p>
              </Notice>
            </div>
          )}
          <form method="post" action="/api/enquiry" onSubmit={submit} className="mt-9 space-y-8">
            <input type="hidden" name="source" value={source} />
            {/* Hidden from people. Automated senders fill it in and are ignored. */}
            <div className="hidden" aria-hidden>
              <label>
                Leave this empty
                <input name="website" tabIndex={-1} autoComplete="off" />
              </label>
            </div>

            <Choices legend="What is it about?" name="topic" options={TOPICS} value={topic} onChange={(value) => setTopic(value as Topic)} />

            <fieldset id="advisers">
              <legend className="font-semibold">Who should receive it?</legend>
              <p className="mt-0.5 text-sm text-muted">Only the firms you tick get your details.</p>
              {advisers.length === 0 && <p className="mt-3">No adviser is listed for this topic yet. Choose another topic.</p>}
              <ul className="mt-2">
                {advisers.map((adviser) => (
                  <li key={adviser.id} className="border-t border-line py-4">
                    <label className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        name="adviser"
                        value={adviser.id}
                        checked={chosen.includes(adviser.id)}
                        onChange={(event) => {
                          setNoAdviser(false)
                          setChosen(event.target.checked ? [...chosen, adviser.id] : chosen.filter((id) => id !== adviser.id))
                        }}
                        className="mt-1 size-5 shrink-0 accent-navy"
                      />
                      <span>
                        <span className="block text-lg font-bold">{adviser.name}</span>
                        <span className="block">{adviser.description}</span>
                        <span className="block text-sm text-muted">{adviser.licence}</span>
                      </span>
                    </label>
                    <p className="mt-1 pl-8 text-sm">
                      <ExternalLink href={adviser.url}>Website of {adviser.name}</ExternalLink>
                    </p>
                  </li>
                ))}
              </ul>
              {noAdviser && (
                <p role="alert" className="mt-1 text-sm font-medium text-danger">
                  Tick at least one adviser.
                </p>
              )}
            </fieldset>

            <div className="grid gap-6 sm:grid-cols-2">
              <Text label="Your name" name="name" autoComplete="name" maxLength={100} required />
              <Text label="Your email" name="email" type="email" autoComplete="email" maxLength={200} required />
              <Text label="Country you live in now" name="country" autoComplete="country-name" maxLength={80} />
              <div>
                <label htmlFor="timing" className="mb-1.5 block font-semibold">
                  When do you need help?
                </label>
                <select id="timing" name="timing" className="control">
                  {TIMINGS.map((timing) => (
                    <option key={timing.value} value={timing.value}>
                      {timing.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="message" className="mb-1.5 block font-semibold">
                What do you want to know?
              </label>
              <p id="message-hint" className="mb-2 text-sm text-muted">
                Leave out ID numbers, bank details and passwords.
              </p>
              <textarea id="message" name="message" rows={5} maxLength={2000} aria-describedby="message-hint" className="control h-auto py-3" />
            </div>

            {figures.length > 0 && (
              <fieldset>
                <legend className="font-semibold">Add figures from your calculations?</legend>
                <p className="mt-0.5 text-sm text-muted">Optional. Nothing is ticked for you, and only ticked lines are sent.</p>
                <ul className="mt-3 space-y-1">
                  {figures.map((line) => (
                    <li key={line}>
                      <label className="flex min-h-11 items-center gap-3">
                        <input type="checkbox" name="figure" value={line} className="size-5 shrink-0 accent-navy" />
                        <span className="num">{line}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              </fieldset>
            )}

            <div className="border-t border-line pt-6">
              <label className="flex items-start gap-3">
                <input type="checkbox" name="consent" value="yes" required className="mt-1 size-5 shrink-0 accent-navy" />
                <span>
                  I agree that Cyprwise passes this request to the advisers I ticked, so they can contact me. I can withdraw at any time by
                  writing to {BUSINESS.contactEmail}.
                </span>
              </label>
              <button type="submit" className="btn btn-primary mt-6 w-full sm:w-auto">
                Send my request
              </button>
            </div>
          </form>
        </div>
        <aside className="h-fit space-y-6 border-t-2 border-navy pt-5 lg:sticky lg:top-24">
          <div>
            <h2 className="text-lg">How we are paid</h2>
            <p className="mt-1.5 text-[0.95rem] text-muted">
              Each adviser pays Cyprwise a fixed fee per request. The fee does not depend on their advice or on whether you hire them, and it
              never changes a result in our tools.
            </p>
          </div>
          <div>
            <h2 className="text-lg">What happens to your details</h2>
            <p className="mt-1.5 text-[0.95rem] text-muted">
              We keep a request for 12 months at most, then erase it. Read the{' '}
              <Link to="/privacy" className="link">
                privacy page
              </Link>
              .
            </p>
          </div>
          <div>
            <h2 className="text-lg">What an adviser charges</h2>
            <p className="mt-1.5 text-[0.95rem] text-muted">Each firm sets its own price. Ask for it in writing before any work starts.</p>
          </div>
        </aside>
      </div>
    </div>
  )
}

function Text({ label, name, ...input }: { label: string; name: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={`field-${name}`} className="mb-1.5 block font-semibold">
        {label}
        {!input.required && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      <input id={`field-${name}`} name={name} className="control" {...input} />
    </div>
  )
}

function Choices({
  legend,
  name,
  options,
  value,
  onChange,
}: {
  legend: string
  name: string
  options: { value: string; label: string }[]
  value: string
  onChange: (value: string) => void
}) {
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className={`relative flex min-h-11 items-center rounded-control border px-4 py-2 text-[0.95rem] has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-copper ${
              option.value === value ? 'border-navy bg-navy font-semibold text-white' : 'border-control bg-white hover:bg-mist'
            }`}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

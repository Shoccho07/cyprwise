import { BUSINESS, FEATURES } from '../../config/business'
import NotFoundPage from '../content/NotFoundPage'

export default function ForAdvisersPage() {
  if (!FEATURES.forAdvisers) return <NotFoundPage />
  const subject = encodeURIComponent('Cyprwise adviser trial')
  const body = encodeURIComponent('Firm:\nLicence and number:\nTopics (company, personal tax, relocation):\nLanguages:\nWebsite:\n')
  return (
    <>
      <section className="on-deep bg-deep text-white">
        <div className="wrap py-14 sm:py-20">
          <h1 className="max-w-4xl text-4xl sm:text-6xl">Clients who already know their numbers</h1>
          <p className="mt-6 max-w-2xl text-lg text-on-deep">
            People use Cyprwise to work out a salary, a dividend or a move to Cyprus. Some of them then ask for a licensed adviser. You
            receive that request with the figures they chose to share.
          </p>
          <a className="btn btn-light mt-8" href={`mailto:${BUSINESS.contactEmail}?subject=${subject}&body=${body}`}>
            Ask for a trial
          </a>
        </div>
      </section>
      <div className="wrap py-14 sm:py-20">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
          <div>
            <h2 className="text-3xl">€{BUSINESS.enquiryPrice} for each qualified request</h2>
            <p className="mt-4 text-muted">
              Start with a {BUSINESS.trialDays}-day trial at that price. No monthly fee and no commission on your work. Prices exclude any
              VAT.
            </p>
          </div>
          <dl>
            {[
              ['What counts as qualified', 'A real person who chose your firm, gave a working email address and agreed to be contacted about a topic you cover.'],
              ['What you do not pay for', 'Duplicates, spam, false contact details and topics you do not cover. Tell us within 14 days.'],
              ['What you receive', 'Name, email, country, topic, timing, the question, and any figures the person ticked. We never add figures ourselves.'],
              ['How visitors see you', 'Your name, your licence and one factual sentence. They tick the firms they want, so you are never sent to someone who did not choose you.'],
            ].map(([term, text]) => (
              <div key={term} className="grid gap-x-8 gap-y-1 border-t border-line py-5 sm:grid-cols-[13rem_1fr]">
                <dt className="font-bold">{term}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </div>
        <section className="mt-16 max-w-3xl">
          <h2 className="text-2xl">Who can join</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5">
            <li>Firms licensed in Cyprus for the service they offer. We check the licence before we list you.</li>
            <li>Firms that reply to a request within two working days.</li>
            <li>Firms that use the details only to answer that request, and follow data protection law.</li>
          </ul>
          <h2 className="mt-10 text-2xl">What money cannot buy</h2>
          <p className="mt-3">
            Partners do not influence our calculations, guides or sources. Every page that mentions partners says that they pay us. We also do
            not promise a number of requests. You will see how many there are before you decide to continue.
          </p>
          <a className="btn btn-primary mt-8" href={`mailto:${BUSINESS.contactEmail}?subject=${subject}&body=${body}`}>
            Ask for a trial
          </a>
          <p className="mt-3 text-sm text-muted">Opens an email to {BUSINESS.contactEmail}.</p>
        </section>
      </div>
    </>
  )
}

import { BUSINESS, DRAFT_TERMS_NOTE, FEATURES, HAS_TERMS } from '../../config/business'
import { DISCLAIMER } from '../../config/brand'
import NotFoundPage from './NotFoundPage'

export default function TermsPage() {
  if (!HAS_TERMS) return <NotFoundPage />
  const { operator, contactEmail, plan } = BUSINESS
  return (
    <div className="wrap py-10 sm:py-14">
      <div className="max-w-[46rem]">
        <h1 className="text-4xl sm:text-5xl">Terms</h1>
        {DRAFT_TERMS_NOTE && <p className="mt-4 text-muted">{DRAFT_TERMS_NOTE}</p>}
        <div className="prose-text mt-8 text-[1.05rem]">
          <h2 className="text-2xl">Who runs Cyprwise</h2>
          <p>
            {operator.name}, {operator.address}.{operator.registration && ` ${operator.registration}.`} Email:{' '}
            <a className="link" href={`mailto:${contactEmail}`}>
              {contactEmail}
            </a>
          </p>
          <h2 className="pt-5 text-2xl">The free tools</h2>
          <p>{DISCLAIMER}</p>
          <p>
            We check the rules carefully and show our sources, but laws change and we can make mistakes. Do not sign, pay or move on the
            basis of a result alone.
          </p>
          {FEATURES.adviserRequests && (
            <>
              <h2 className="pt-5 text-2xl">Adviser requests</h2>
              <p>
                We pass your request to the firms you choose. Each firm is independent and responsible for its own advice and prices. Your
                contract is with that firm and not with us. Firms pay us a fixed fee for each request.
              </p>
            </>
          )}
          {FEATURES.plan && (
            <>
              <h2 className="pt-5 text-2xl">The relocation plan</h2>
              <p>
                The plan costs €{plan.price} once. It is a personal document built from your answers and our calculations. It is not advice, and
                it does not replace an adviser. You may use it for yourself and your household, and show it to your advisers.
              </p>
              <p>
                The payment service Paddle is the seller. Its terms and your legal rights, including any right to withdraw, are shown in the
                checkout. If the plan does not open or contains a clear error, write to us and we will fix it or arrange a refund.
              </p>
            </>
          )}
          <h2 className="pt-5 text-2xl">Your rights</h2>
          <p>Nothing here limits rights that consumers have by law in the country where they live.</p>
        </div>
      </div>
    </div>
  )
}

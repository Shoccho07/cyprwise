import { useState } from 'react'
import { Link } from 'react-router'
import { PRIVACY_CLAIM } from '../../config/brand'
import { BUSINESS, FEATURES, HAS_TERMS, listedAdvisers } from '../../config/business'
import { clearAllStored } from '../../utils/storage'

export default function PrivacyPage() {
  const [cleared, setCleared] = useState(false)
  return (
    <div className="wrap py-10 sm:py-14">
      <div className="max-w-[46rem]">
        <h1 className="text-4xl sm:text-5xl">Privacy</h1>
        <p className="mt-5 text-xl leading-relaxed">{PRIVACY_CLAIM}</p>
        <div className="prose-text mt-10 text-[1.05rem]">
          <h2 className="text-2xl">What is saved, and where</h2>
          <p>
            Your answers in the tools are saved in your browser’s local storage, so you can close the page and continue later.
            They stay on this device. Other people who use this browser can see them.
          </p>
          <h2 className="pt-5 text-2xl">What we do not use</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>No accounts</li>
            <li>No cookies set by Cyprwise</li>
            <li>No analytics, advertising or tracking scripts</li>
            <li>No fonts, scripts or images from other companies{FEATURES.plan && ', except the payment window on the checkout page'}</li>
          </ul>
          <h2 className="pt-5 text-2xl">How this is enforced</h2>
          <p>
            Every calculator page comes with a security policy that blocks scripts from making network requests and blocks forms from being
            sent. You can check this yourself in the network tab of your browser’s developer tools.
          </p>
          {FEATURES.adviserRequests && (
            <>
              <h2 className="pt-5 text-2xl">When you ask for an adviser</h2>
              <p>
                This is the one place where you can send us something, and only when you press the button. We then process your name, email,
                country, question and any figures you ticked, because you agreed to it. We pass them to the firms you chose:{' '}
                {listedAdvisers(BUSINESS)
                  .map((adviser) => adviser.name)
                  .join(', ')}
                . Each firm is responsible for how it uses them to answer you.
              </p>
              <p>
                We store a request at Cloudflare for 12 months at most and then erase it. Our email service delivers it to the firm. You can
                ask us for a copy, a correction or deletion, or withdraw your agreement, at any time.
              </p>
            </>
          )}
          {FEATURES.plan && (
            <>
              <h2 className="pt-5 text-2xl">When you buy the plan</h2>
              <p>
                Paddle sells the plan and processes your payment under its own privacy policy. We ask Paddle only whether an order was paid.
                Your answers stay in your browser and are never part of the order.
              </p>
            </>
          )}
          {(FEATURES.adviserRequests || FEATURES.plan) && (
            <>
              <h2 className="pt-5 text-2xl">What we count</h2>
              <p>
                We count how often the adviser and plan buttons are used on each day and from which page. The count holds no address, no cookie
                and nothing else about you.
              </p>
            </>
          )}
          <h2 className="pt-5 text-2xl">What our host can see</h2>
          <p>
            The site is hosted by Cloudflare. Like any host, it processes technical data such as your IP address to deliver pages and
            block attacks. It never receives what you type into the tools.
          </p>
          {HAS_TERMS && (
            <>
              <h2 className="pt-5 text-2xl">Who is responsible</h2>
              <p>
                {BUSINESS.operator.name}, {BUSINESS.operator.address},{' '}
                <a className="link" href={`mailto:${BUSINESS.contactEmail}`}>
                  {BUSINESS.contactEmail}
                </a>
                . You can also complain to the Commissioner for Personal Data Protection in Cyprus. Our{' '}
                <Link className="link" to="/terms">
                  terms
                </Link>{' '}
                explain the rest.
              </p>
            </>
          )}
          <p>Links to other websites open in a new tab. Those sites have their own privacy rules.</p>
        </div>
        <section className="panel mt-10 p-6">
          <h2 className="text-xl">Erase everything saved on this device</h2>
          <p className="mt-1.5 text-muted">This removes your answers from all tools{FEATURES.plan && ' and the key of a plan you bought. Save your personal plan link first'}. You cannot undo it.</p>
          <button
            type="button"
            className="btn btn-primary mt-5"
            onClick={() => {
              clearAllStored()
              setCleared(true)
            }}
          >
            Erase my saved answers
          </button>
          <p role="status" className="mt-3 font-semibold text-emerald-ink">
            {cleared && 'Your saved answers are erased.'}
          </p>
        </section>
      </div>
    </div>
  )
}

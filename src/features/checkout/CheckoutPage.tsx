import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Notice } from '../../components/feedback/Feedback'
import { BUSINESS, FEATURES, IS_DEMO, IS_PREVIEW_FILE } from '../../config/business'
import NotFoundPage from '../content/NotFoundPage'

interface PaddleEvent {
  name?: string
  data?: { transaction_id?: string }
}
interface PaddleJs {
  Environment: { set(name: 'sandbox'): void }
  Initialize(options: { token: string; eventCallback(event: PaddleEvent): void }): void
  Checkout: { open(options: { items: { priceId: string; quantity: number }[] }): void }
}
declare global {
  interface Window {
    Paddle?: PaddleJs
  }
}

const STATUS: Record<string, string> = {
  unknown: 'We could not find a paid plan for that order number. It starts with txn_ and has 26 more characters.',
  pending: 'Your payment is still being processed. Wait a minute, then open your plan with the order number below.',
  unavailable: 'We could not check your order just now. If you paid, your order is safe. Try again in a few minutes.',
}

export default function CheckoutPage() {
  return FEATURES.plan ? <Checkout /> : <NotFoundPage />
}

function Checkout() {
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [status, setStatus] = useState<string | undefined>()
  const [order, setOrder] = useState('')

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    setStatus(STATUS[params.get('status') ?? ''])
    setOrder(params.get('order') ?? '')
    if (IS_DEMO) {
      setState('ready')
      return
    }
    const script = document.createElement('script')
    script.src = 'https://cdn.paddle.com/paddle/v2/paddle.js'
    script.onerror = () => setState('failed')
    script.onload = () => {
      const paddle = window.Paddle
      if (!paddle) return setState('failed')
      if (BUSINESS.plan.paddleToken.startsWith('test_')) paddle.Environment.set('sandbox')
      paddle.Initialize({
        token: BUSINESS.plan.paddleToken,
        eventCallback: (event) => {
          const transaction = event.data?.transaction_id
          if (event.name === 'checkout.completed' && transaction) window.location.assign(`/api/unlock?order=${encodeURIComponent(transaction)}`)
        },
      })
      setState('ready')
    }
    document.head.append(script)
    return () => script.remove()
  }, [])

  const pay = useCallback(() => {
    window.Paddle?.Checkout.open({ items: [{ priceId: BUSINESS.plan.paddlePriceId, quantity: 1 }] })
  }, [])

  return (
    <div className="wrap max-w-3xl py-10 sm:py-14">
      <h1 className="text-4xl sm:text-5xl">Relocation plan, €{BUSINESS.plan.price}</h1>
      <p className="mt-4 text-lg text-muted">One payment, no subscription. Your plan opens as soon as the payment is confirmed.</p>
      {status && (
        <div className="mt-6" role="alert">
          <Notice tone="warning">
            <p>{status}</p>
          </Notice>
        </div>
      )}
      <section className="mt-9 border-t-2 border-navy pt-6">
        <ul className="list-disc space-y-2 pl-5">
          <li>Paddle sells the plan for us and handles the payment, tax and receipt. We never see your card.</li>
          <li>Your answers are not part of the payment. They stay in your browser.</li>
          <li>The plan contains estimates and is not tax or legal advice.</li>
          <li>
            Read the{' '}
            <Link to="/terms" className="link">
              terms and refunds
            </Link>{' '}
            before you buy.
          </li>
        </ul>
        {state === 'failed' ? (
          <p role="alert" className="mt-6 font-semibold text-danger">
            The payment window could not load. Switch off your ad blocker for this page and reload it.
          </p>
        ) : (
          <button type="button" className="btn btn-primary mt-7" disabled={state === 'loading' || IS_DEMO} onClick={pay}>
            {IS_DEMO ? 'Payment is off in this preview' : state === 'loading' ? 'Loading payment…' : 'Pay with Paddle'}
          </button>
        )}
      </section>
      <section className="mt-14">
        <h2 className="text-2xl">Already bought it?</h2>
        <form
          method="get"
          action="/api/unlock"
          className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"
          onSubmit={(event) => {
            if (IS_PREVIEW_FILE) event.preventDefault()
          }}
        >
          <div className="flex-1">
            <label htmlFor="order" className="mb-1.5 block font-semibold">
              Order number
            </label>
            <input
              id="order"
              name="order"
              className="control"
              placeholder="txn_…"
              pattern="txn_[a-z0-9]{26}"
              title="The order number starts with txn_ and has 26 more characters"
              required
              value={order}
              onChange={(event) => setOrder(event.target.value.trim())}
            />
          </div>
          <button type="submit" className="btn btn-quiet h-12">
            Open my plan
          </button>
        </form>
      </section>
    </div>
  )
}

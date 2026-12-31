import { signPlan } from '../_lib/planKey.ts'
import { redirect, type Context } from '../_lib/types.ts'

interface PaddleTransaction {
  data?: { status?: string; items?: { price?: { id?: string } | null }[] }
}

/** Asks Paddle whether the plan was really paid for, then hands the browser a signed key. */
export async function onRequestGet({ request, env }: Context): Promise<Response> {
  const transaction = new URL(request.url).searchParams.get('order') ?? ''
  if (!/^txn_[a-z\d]{26}$/.test(transaction)) return redirect('/checkout?status=unknown')
  if (!env.PADDLE_API_KEY || !env.PADDLE_PRICE_ID || !env.PLAN_SIGNING_KEY) return redirect(`/checkout?status=unavailable&order=${transaction}`)

  const host = env.PADDLE_ENV === 'sandbox' ? 'https://sandbox-api.paddle.com' : 'https://api.paddle.com'
  try {
    const response = await fetch(`${host}/transactions/${transaction}`, {
      headers: { Authorization: `Bearer ${env.PADDLE_API_KEY}` },
    })
    if (response.status === 404) return redirect('/checkout?status=unknown')
    if (!response.ok) return redirect(`/checkout?status=unavailable&order=${transaction}`)
    const { data } = (await response.json()) as PaddleTransaction
    if (!data?.items?.some((item) => item.price?.id === env.PADDLE_PRICE_ID)) return redirect('/checkout?status=unknown')
    if (data.status !== 'paid' && data.status !== 'completed') return redirect(`/checkout?status=pending&order=${transaction}`)
    // The part after # never leaves the browser again.
    return redirect(`/plan#key=${await signPlan(transaction, env.PLAN_SIGNING_KEY)}`)
  } catch {
    return redirect(`/checkout?status=unavailable&order=${transaction}`)
  }
}

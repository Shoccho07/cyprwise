import { enquiryText, readEnquiry, type Enquiry } from '../_lib/enquiry.ts'
import { redirect, type Context, type Env } from '../_lib/types.ts'

const MAX_BYTES = 20_000

function adviserEmails(env: Env): Record<string, string> {
  try {
    return JSON.parse(env.ADVISER_EMAILS ?? '{}') as Record<string, string>
  } catch {
    return {}
  }
}

async function sendMail(env: Env, to: string, enquiry: Enquiry, reference: string): Promise<boolean> {
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: env.MAIL_FROM,
        to: [to],
        reply_to: enquiry.email,
        subject: `New enquiry from Cyprwise (${reference})`,
        text: enquiryText(enquiry, reference),
      }),
    })
    return response.ok
  } catch {
    return false
  }
}

/** Receives the form on /adviser. Plain form posts only, so it works without any script. */
export async function onRequestPost({ request, env }: Context): Promise<Response> {
  // Other websites must not be able to send this form for a visitor.
  const origin = request.headers.get('Origin')
  if (origin !== new URL(request.url).origin) return redirect('/adviser?error=invalid')
  if (Number(request.headers.get('Content-Length') ?? 0) > MAX_BYTES) return redirect('/adviser?error=invalid')

  let enquiry: Enquiry | null = null
  try {
    enquiry = readEnquiry(await request.formData())
  } catch {
    // Not a form. Treated like any other invalid request.
  }
  if (!enquiry) return redirect('/adviser?error=invalid')

  const reference = crypto.randomUUID().slice(0, 8).toUpperCase()
  const emails = adviserEmails(env)
  let accepted = false

  for (const adviser of enquiry.advisers) {
    const address = emails[adviser]
    const sent = Boolean(address && env.RESEND_API_KEY && env.MAIL_FROM) && (await sendMail(env, address as string, enquiry, reference))
    let stored = false
    if (env.DB) {
      try {
        await env.DB.prepare(
          `INSERT INTO enquiries (reference, created_at, adviser, name, email, country, topic, timing, message, figures, source, sent)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
          .bind(
            reference,
            new Date().toISOString(),
            adviser,
            enquiry.name,
            enquiry.email,
            enquiry.country,
            enquiry.topic,
            enquiry.timing,
            enquiry.message,
            enquiry.figures.join('\n'),
            enquiry.source,
            sent ? 1 : 0,
          )
          .run()
        stored = true
      } catch (error) {
        console.error('Enquiry could not be stored', reference, error instanceof Error ? error.message : '')
      }
    }
    accepted ||= sent || stored
  }
  // Never tell someone their request was sent when nobody received it.
  return accepted ? redirect(`/request-sent?ref=${reference}`) : redirect('/adviser?error=unavailable')
}

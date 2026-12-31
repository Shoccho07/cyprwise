import { SOURCES } from '../_lib/enquiry.ts'
import { redirect, type Context } from '../_lib/types.ts'

const TARGETS: Record<string, string> = { adviser: '/adviser', plan: '/plan' }

/**
 * Counts how often each button is used, then opens the page. It stores a day, a button and a
 * number. No address, no cookie and nothing about the person.
 */
export async function onRequestGet({ request, env, params }: Context): Promise<Response> {
  const target = String(params['target'])
  const page = TARGETS[target]
  if (!page) return redirect('/', 302)
  const from = SOURCES.find((source) => source === new URL(request.url).searchParams.get('from')) ?? 'direct'
  if (env.DB) {
    try {
      await env.DB.prepare(
        `INSERT INTO clicks (day, target, source, total) VALUES (?, ?, ?, 1)
         ON CONFLICT (day, target, source) DO UPDATE SET total = total + 1`,
      )
        .bind(new Date().toISOString().slice(0, 10), target, from)
        .run()
    } catch {
      // Counting must never stop a visitor.
    }
  }
  return redirect(target === 'adviser' ? `${page}?from=${from}` : page, 302)
}

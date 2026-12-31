/** The small part of Cloudflare's API that these functions use. */
export interface Statement {
  bind(...values: (string | number | null)[]): Statement
  run(): Promise<unknown>
}
export interface Database {
  prepare(sql: string): Statement
}

export interface Env {
  /** D1 database that keeps enquiries and daily counts. */
  DB?: Database
  /** Optional: sends each enquiry straight to the adviser through Resend. */
  RESEND_API_KEY?: string
  /** Sender address you verified at Resend, for example "Cyprwise <enquiries@cyprwise.com>". */
  MAIL_FROM?: string
  /** Where enquiries go, as JSON: {"smith-tax":"clients@smith.example"} */
  ADVISER_EMAILS?: string
  /** Paddle server API key with permission to read transactions. */
  PADDLE_API_KEY?: string
  PADDLE_PRICE_ID?: string
  /** "sandbox" while you test. */
  PADDLE_ENV?: string
  /** Private key from "npm run keys". */
  PLAN_SIGNING_KEY?: string
}

export interface Context {
  request: Request
  env: Env
  params: Record<string, string | string[]>
}

export const redirect = (location: string, status = 303) =>
  new Response(null, { status, headers: { Location: location, 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } })

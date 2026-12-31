import { afterEach, describe, expect, it, vi } from 'vitest'
import { onRequestPost } from '../../functions/api/enquiry'
import { onRequestGet as unlock } from '../../functions/api/unlock'
import { onRequestGet as go } from '../../functions/go/[target]'
import { readEnquiry } from '../../functions/_lib/enquiry'
import { createKeys, isValidPlanKey, signPlan } from '../../functions/_lib/planKey'
import type { Database, Env } from '../../functions/_lib/types'
import { LIVE, listedAdvisers, requirements } from '../config/business'

const valid = {
  name: 'Maria Example',
  email: 'maria@example.com',
  topic: 'company',
  timing: 'now',
  adviser: 'smith-tax',
  consent: 'yes',
  message: 'How do I pay myself?',
  source: 'founder',
}
const form = (change: Record<string, string> = {}) => {
  const data = new FormData()
  for (const [key, value] of Object.entries({ ...valid, ...change })) data.append(key, value)
  return data
}
const post = (env: Env, data = form(), origin = 'https://cyprwise.test') =>
  onRequestPost({
    request: new Request('https://cyprwise.test/api/enquiry', { method: 'POST', body: data, headers: { Origin: origin } }),
    env,
    params: {},
  })
const place = (response: Response) => response.headers.get('Location')

function fakeDatabase(fail = false) {
  const rows: (string | number | null)[][] = []
  const database: Database = {
    prepare: () => {
      let values: (string | number | null)[] = []
      const statement = {
        bind: (...next: (string | number | null)[]) => {
          values = next
          return statement
        },
        run: async () => {
          if (fail) throw new Error('offline')
          rows.push(values)
        },
      }
      return statement
    },
  }
  return { database, rows }
}

afterEach(() => vi.unstubAllGlobals())

describe('reading a request', () => {
  it('accepts a complete form', () => expect(readEnquiry(form())).toMatchObject({ name: 'Maria Example', advisers: ['smith-tax'], figures: [] }))
  it.each([
    ['no consent', { consent: '' }],
    ['an automated sender', { website: 'spam' }],
    ['a broken email', { email: 'maria@example' }],
    ['two emails', { email: 'a@b.com,c@d.com' }],
    ['no name', { name: '  ' }],
    ['an unknown topic', { topic: 'crypto' }],
    ['a strange adviser', { adviser: '../../x' }],
  ])('refuses %s', (_, change) => expect(readEnquiry(form(change))).toBeNull())
  it('removes line breaks that could forge an email header', () => {
    expect(readEnquiry(form({ name: 'Maria\r\nBcc: x@y.com' }))?.name).not.toMatch(/[\r\n]/)
  })
  it('limits long text', () => expect(readEnquiry(form({ message: 'a'.repeat(9_000) }))?.message).toHaveLength(2_000))
})

describe('handling a request', () => {
  it('stores it and confirms with a reference', async () => {
    const { database, rows } = fakeDatabase()
    expect(place(await post({ DB: database }))).toMatch(/^\/request-sent\?ref=[A-F0-9]{8}$/)
    expect(rows).toHaveLength(1)
    expect(rows[0]).toContain('maria@example.com')
  })
  it('emails the chosen adviser only, with replies going to the visitor', async () => {
    const send = vi.fn(async (_url: string, _init: RequestInit) => new Response('{}'))
    vi.stubGlobal('fetch', send)
    const env = { RESEND_API_KEY: 'k', MAIL_FROM: 'Cyprwise <e@cyprwise.test>', ADVISER_EMAILS: '{"smith-tax":"in@smith.test","other":"in@other.test"}' }
    expect(place(await post(env))).toMatch(/request-sent/)
    expect(send).toHaveBeenCalledTimes(1)
    const body = JSON.parse(String(send.mock.calls[0]?.[1].body))
    expect(body).toMatchObject({ to: ['in@smith.test'], reply_to: 'maria@example.com' })
  })
  it('never claims success when nobody received it', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(place(await post({}))).toBe('/adviser?error=unavailable')
    expect(place(await post({ DB: fakeDatabase(true).database }))).toBe('/adviser?error=unavailable')
  })
  it('refuses forms sent from another website', async () => {
    const { database, rows } = fakeDatabase()
    expect(place(await post({ DB: database }, form(), 'https://evil.test'))).toBe('/adviser?error=invalid')
    expect(rows).toHaveLength(0)
  })
})

describe('counted links', () => {
  const visit = (target: string, from: string, env: Env = {}) =>
    go({ request: new Request(`https://cyprwise.test/go/${target}?from=${from}`), env, params: { target } })
  it('opens the page and stores no personal data', async () => {
    const { database, rows } = fakeDatabase()
    expect(place(await visit('adviser', 'salary', { DB: database }))).toBe('/adviser?from=salary')
    expect(rows[0]).toEqual([expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/), 'adviser', 'salary'])
  })
  it('never redirects anywhere else', async () => {
    expect(place(await visit('https:%2F%2Fevil.test', 'x'))).toBe('/')
    expect(place(await visit('plan', '//evil.test'))).toBe('/plan')
  })
  it('works when the database is down', async () => expect(place(await visit('plan', 'home', { DB: fakeDatabase(true).database }))).toBe('/plan'))
})

describe('opening a paid plan', () => {
  const order = `txn_${'a1'.repeat(13)}`
  const open = async (paddle: unknown, status = 200, id = order) => {
    const keys = await createKeys()
    const call = vi.fn(async () => new Response(JSON.stringify(paddle), { status }))
    vi.stubGlobal('fetch', call)
    const response = await unlock({
      request: new Request(`https://cyprwise.test/api/unlock?order=${id}`),
      env: { PADDLE_API_KEY: 'k', PADDLE_PRICE_ID: 'pri_1', PLAN_SIGNING_KEY: keys.privateKey },
      params: {},
    })
    return { location: place(response) ?? '', keys, call }
  }
  const paid = { data: { status: 'completed', items: [{ price: { id: 'pri_1' } }] } }

  it('gives a key that the browser accepts', async () => {
    const { location, keys } = await open(paid)
    const key = location.replace('/plan#key=', '')
    expect(await isValidPlanKey(key, keys.publicKey)).toBe(true)
    expect(await isValidPlanKey(`x${key}`, keys.publicKey)).toBe(false)
    expect(await isValidPlanKey(key, (await createKeys()).publicKey)).toBe(false)
    expect(await isValidPlanKey('made-up', keys.publicKey)).toBe(false)
  })
  it('refuses unpaid orders, other products and unknown numbers', async () => {
    expect((await open({ data: { ...paid.data, status: 'ready' } })).location).toContain('status=pending')
    expect((await open({ data: { status: 'completed', items: [{ price: { id: 'pri_2' } }] } })).location).toContain('status=unknown')
    expect((await open({}, 404)).location).toContain('status=unknown')
    expect((await open({}, 500)).location).toContain('status=unavailable')
  })
  it('does not contact Paddle for a malformed number', async () => {
    const { location, call } = await open(paid, 200, '../customers')
    expect(location).toContain('status=unknown')
    expect(call).not.toHaveBeenCalled()
  })
  it('signs without storing anything', async () => {
    const keys = await createKeys()
    expect(await isValidPlanKey(await signPlan(order, keys.privateKey), keys.publicKey)).toBe(true)
  })
})

describe('switches', () => {
  it('keeps every income feature off until it is complete', () => {
    for (const list of Object.values(requirements(LIVE))) expect(list.every((item) => item.done)).toBe(false)
  })
  it('never lists an adviser without a licence note', () => {
    const adviser = { id: 'a', name: 'A', licence: '', description: '', url: 'https://a.test', topics: [] }
    expect(listedAdvisers({ ...LIVE, advisers: [adviser] })).toEqual([])
  })
})

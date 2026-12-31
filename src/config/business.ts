/**
 * EVERYTHING YOU NEED TO FILL IN TO EARN MONEY WITH CYPRWISE.
 *
 * Each feature stays hidden until its details below are complete, so an unfinished setting can
 * never show visitors a broken form or a checkout that does not work.
 * Run "npm run ready" to see what is still missing. The README explains each step.
 */
export interface Adviser {
  /** Short code without spaces, for example "smith-tax". Used in your enquiry list. */
  id: string
  name: string
  /** What the firm is licensed to do, and by whom. Check this yourself before you add it. */
  licence: string
  /** One factual sentence. No praise and no offers the firm has not confirmed in writing. */
  description: string
  url: string
  topics: Topic[]
}

export type Topic = 'company' | 'personal' | 'relocation'

export interface Business {
  /** Shown to visitors and advisers. Turns on the "For advisers" page. */
  contactEmail: string
  /** Who runs the site. The law expects this on a site that sells or collects enquiries. */
  operator: { name: string; address: string; registration: string }
  /** Firms that signed an agreement with you. The first one turns on adviser requests. */
  advisers: Adviser[]
  /** What an adviser pays for each qualified enquiry, in euro. Shown on the "For advisers" page. */
  enquiryPrice: number
  /** Length of the paid trial you offer to advisers, in days. */
  trialDays: number
  plan: {
    /** Shown on the site. Must match the price in Paddle. */
    price: number
    /** Paddle client-side token. It starts with live_ or test_. */
    paddleToken: string
    /** Paddle price ID. It starts with pri_. */
    paddlePriceId: string
    /** From "npm run keys". Lets the browser check that a purchase is real. */
    publicKey: string
  }
  /** Optional sign-up page at a newsletter service, for emails about rule changes. */
  newsletterUrl: string
}

export const LIVE: Business = {
  contactEmail: '',
  operator: { name: '', address: '', registration: '' },
  advisers: [],
  enquiryPrice: 25,
  trialDays: 60,
  plan: { price: 29, paddleToken: '', paddlePriceId: '', publicKey: '' },
  newsletterUrl: '',
}

/** Invented details for previews and tests. Used only when the site is built with VITE_DEMO=1. */
const DEMO: Business = {
  contactEmail: 'hello@example.com',
  operator: { name: 'Sample operator', address: 'Sample address, Cyprus', registration: '' },
  advisers: [
    {
      id: 'sample-tax',
      name: 'Sample Tax Firm',
      licence: 'Sample entry. A real one names the licence and who issued it.',
      description: 'This is where the firm’s own one-line description goes.',
      url: 'https://example.com',
      topics: ['company', 'personal'],
    },
    {
      id: 'sample-relocation',
      name: 'Sample Relocation Firm',
      licence: 'Sample entry. A real one names the licence and who issued it.',
      description: 'This is where the firm’s own one-line description goes.',
      url: 'https://example.com',
      topics: ['relocation'],
    },
  ],
  enquiryPrice: 25,
  trialDays: 60,
  plan: {
    price: 29,
    paddleToken: 'test_demo',
    paddlePriceId: 'pri_demo',
    publicKey: 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE4rvP8cCmB2-DAdkjKRMMSdBn6ZMbYA5ssFtKL-CnP1s0uTQ2dS74cwtkrP6cecUmPDcHIKijSsig9AXflzlCzA',
  },
  newsletterUrl: 'https://example.com/newsletter',
}

export const IS_DEMO = import.meta.env.VITE_DEMO === '1'
/** The single-file preview has no server, so forms and checkout only pretend there. */
export const IS_PREVIEW_FILE = import.meta.env.VITE_ROUTER === 'memory'

export const BUSINESS: Business = IS_DEMO ? DEMO : LIVE

export interface Requirement {
  label: string
  done: boolean
}

export function requirements(business: Business) {
  const identity: Requirement[] = [
    { label: 'Your contact email', done: business.contactEmail.includes('@') },
    { label: 'Your name or company name', done: business.operator.name.trim() !== '' },
    { label: 'Your address', done: business.operator.address.trim() !== '' },
  ]
  return {
    forAdvisers: [identity[0] as Requirement],
    adviserRequests: [
      ...identity,
      { label: 'At least one adviser with a licence and an https:// link', done: listedAdvisers(business).length > 0 },
    ],
    plan: [
      ...identity,
      { label: 'Paddle client-side token', done: /^(live|test)_/.test(business.plan.paddleToken) },
      { label: 'Paddle price ID', done: business.plan.paddlePriceId.startsWith('pri_') },
      { label: 'Public key from "npm run keys"', done: business.plan.publicKey !== '' },
    ],
    newsletter: [{ label: 'Newsletter sign-up link', done: business.newsletterUrl.startsWith('https://') }],
  }
}

/** Advisers without a licence note or a secure link are never shown. */
export function listedAdvisers(business: Business): Adviser[] {
  return business.advisers.filter((adviser) => adviser.licence.trim() !== '' && adviser.url.startsWith('https://'))
}

const ready = (list: Requirement[]) => list.every((item) => item.done)
const needs = requirements(BUSINESS)

export const FEATURES = {
  forAdvisers: ready(needs.forAdvisers),
  adviserRequests: ready(needs.adviserRequests),
  plan: ready(needs.plan),
  newsletter: ready(needs.newsletter),
} as const

/** Terms are needed as soon as visitors can buy something or send an enquiry. */
export const HAS_TERMS = FEATURES.adviserRequests || FEATURES.plan

/** Pages that may send a form or load the checkout. They have their own security policy. */
export const OPEN_PAGES: readonly string[] = ['/adviser', '/checkout']

/** Shown above the terms until a lawyer has read them. Set it to '' afterwards. */
export const DRAFT_TERMS_NOTE = IS_DEMO ? 'Draft for review by a lawyer.' : ''

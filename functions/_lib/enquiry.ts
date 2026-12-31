export const TOPICS = ['company', 'personal', 'relocation'] as const
export const TIMINGS = ['now', 'three-months', 'later', 'already-here'] as const
export const SOURCES = ['home', 'salary', 'founder', 'mix', 'residency', 'cost', 'checklist', 'plan', 'example', 'guide', 'direct'] as const

export interface Enquiry {
  name: string
  email: string
  country: string
  topic: (typeof TOPICS)[number]
  timing: (typeof TIMINGS)[number]
  message: string
  /** Lines the visitor chose to add from their calculations. */
  figures: string[]
  advisers: string[]
  source: (typeof SOURCES)[number]
}

const EMAIL = /^[^\s@<>"',;:]+@[^\s@<>"',;:]+\.[^\s@<>"',;:]{2,}$/

const clean = (value: FormDataEntryValue | null, max: number, lines = false) =>
  (typeof value === 'string' ? value : '')
    // Control characters could break an email header or a spreadsheet.
    .replace(lines ? /[^\P{C}\n]/gu : /\p{C}/gu, ' ')
    .trim()
    .slice(0, max)

const oneOf = <T extends string>(value: string, options: readonly T[]) => options.find((option) => option === value)

/** Returns null for anything incomplete, automated or without consent. */
export function readEnquiry(form: FormData): Enquiry | null {
  // People never see this field, so only automated senders fill it in.
  if (clean(form.get('website'), 200) !== '') return null
  if (form.get('consent') !== 'yes') return null

  const name = clean(form.get('name'), 100)
  const email = clean(form.get('email'), 200)
  const topic = oneOf(clean(form.get('topic'), 40), TOPICS)
  const timing = oneOf(clean(form.get('timing'), 40), TIMINGS)
  const advisers = form
    .getAll('adviser')
    .map((value) => clean(value, 60))
    .filter((id) => /^[a-z0-9-]+$/.test(id))
    .slice(0, 3)
  if (!name || !EMAIL.test(email) || !topic || !timing || advisers.length === 0) return null

  return {
    name,
    email,
    topic,
    timing,
    advisers: [...new Set(advisers)],
    country: clean(form.get('country'), 80),
    message: clean(form.get('message'), 2_000, true),
    figures: form
      .getAll('figure')
      .map((value) => clean(value, 200))
      .filter(Boolean)
      .slice(0, 12),
    source: oneOf(clean(form.get('source'), 40), SOURCES) ?? 'direct',
  }
}

const TOPIC_TEXT = { company: 'Company and dividends', personal: 'Personal tax and residency', relocation: 'Relocation and permits' }
const TIMING_TEXT = {
  now: 'As soon as possible',
  'three-months': 'Within three months',
  later: 'Later',
  'already-here': 'Already in Cyprus',
}

export function enquiryText(enquiry: Enquiry, reference: string): string {
  return [
    `Reference: ${reference}`,
    '',
    `Name: ${enquiry.name}`,
    `Email: ${enquiry.email}`,
    `Lives in: ${enquiry.country || 'Not given'}`,
    `Topic: ${TOPIC_TEXT[enquiry.topic]}`,
    `Timing: ${TIMING_TEXT[enquiry.timing]}`,
    '',
    'Message:',
    enquiry.message || 'None',
    '',
    ...(enquiry.figures.length ? ['Figures the person chose to share (Cyprwise estimates):', ...enquiry.figures.map((line) => `- ${line}`), ''] : []),
    'The person agreed that Cyprwise passes these details to you so you can reply. Do not use them for anything else.',
  ].join('\n')
}

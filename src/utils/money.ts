/** Round to whole cents without the usual floating point surprises (1.005 → 1.01). */
export function toCents(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.sign(value) * (Math.round((Math.abs(value) + Number.EPSILON) * 100) / 100)
}

/** Treats negative, missing and non-finite values as zero. */
export function atLeastZero(value: number | null | undefined): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0
}

const whole = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
const exact = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2 })
const plain = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 })

export function formatEuro(value: number, options: { cents?: boolean } = {}): string {
  const rounded = options.cents ? toCents(value) : Math.round(value)
  // Avoid showing "-€0".
  return (options.cents ? exact : whole).format(rounded === 0 ? 0 : rounded)
}

export function formatNumber(value: number): string {
  return plain.format(value)
}

export function formatPercent(share: number, digits = 1): string {
  return `${Number((share * 100).toFixed(digits))}%`
}

/**
 * Reads an amount typed by a person. Accepts "60000", "60,000", "60.000", "€ 60 000",
 * "1.234,56" and "1,234.56". A single separator followed by exactly three digits is read
 * as a thousands separator, because that is what people in Cyprus mean by it.
 * Returns null for an empty field and NaN for something that is not a number.
 */
export function parseAmount(text: string): number | null {
  const cleaned = text.replace(/[€%\s\u00a0\u202f']/g, '')
  if (cleaned === '') return null
  if (!/^-?[\d.,]+$/.test(cleaned) || !/\d/.test(cleaned)) return Number.NaN

  const lastDot = cleaned.lastIndexOf('.')
  const lastComma = cleaned.lastIndexOf(',')
  let normalised: string

  if (lastDot >= 0 && lastComma >= 0) {
    const decimal = lastDot > lastComma ? '.' : ','
    const thousands = decimal === '.' ? ',' : '.'
    normalised = cleaned.split(thousands).join('').replace(decimal, '.')
  } else if (lastDot >= 0 || lastComma >= 0) {
    const separator = lastDot >= 0 ? '.' : ','
    const parts = cleaned.split(separator)
    const groupsOfThree = parts.slice(1).every((part) => part.length === 3)
    const looksLikeThousands = groupsOfThree && !/^-?0?$/.test(parts[0] ?? '')
    if (looksLikeThousands) normalised = parts.join('')
    else if (parts.length === 2) normalised = parts.join('.')
    else return Number.NaN
  } else {
    normalised = cleaned
  }
  const value = Number(normalised)
  return Number.isFinite(value) ? value : Number.NaN
}

/** An amount that is taken away, without ever showing "−€0". */
export function formatMinus(value: number, options: { cents?: boolean } = {}): string {
  const text = formatEuro(value, options)
  return /[1-9]/.test(text) ? `−${text}` : text
}

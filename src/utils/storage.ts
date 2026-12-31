/** Everything Cyprwise saves uses this prefix, stays in this browser and can be erased in one step. */
const PREFIX = 'cyprwise:v1:'
const CLEARED = 'cyprwise:cleared'

export function readStored(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(PREFIX + key)
    return raw === null ? undefined : JSON.parse(raw)
  } catch {
    return undefined
  }
}

export function writeStored(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    // Storage can be blocked or full. The calculators still work without it.
  }
}

export function clearAllStored(): void {
  try {
    for (const key of Object.keys(window.localStorage)) {
      if (key.startsWith(PREFIX)) window.localStorage.removeItem(key)
    }
  } catch {
    // Nothing to clear when storage is blocked.
  }
  window.dispatchEvent(new Event(CLEARED))
}

export function onStorageCleared(listener: () => void): () => void {
  window.addEventListener(CLEARED, listener)
  return () => window.removeEventListener(CLEARED, listener)
}

/** Copies saved values over the defaults, ignoring unknown keys and values of the wrong type. */
export function mergeStored<T extends object>(defaults: T, stored: unknown): T {
  if (typeof stored !== 'object' || stored === null || Array.isArray(stored)) return defaults
  const saved = stored as Record<string, unknown>
  const merged = { ...defaults } as unknown as Record<string, unknown>
  for (const [key, fallback] of Object.entries(defaults)) {
    if (!(key in saved)) continue
    const value = saved[key]
    const simple = ['string', 'number', 'boolean'].includes(typeof value)
    if (typeof value === 'number' && !Number.isFinite(value)) continue
    if (fallback === null ? simple || value === null : typeof value === typeof fallback && simple) merged[key] = value
    else if (typeof fallback === 'number' && value === null) merged[key] = null
  }
  return merged as T
}

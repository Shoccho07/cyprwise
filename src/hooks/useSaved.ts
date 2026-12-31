import { useCallback, useEffect, useRef, useState } from 'react'
import { onStorageCleared, readStored, writeStored } from '../utils/storage'

/**
 * State that is remembered in this browser. The first render always uses the defaults, so it
 * matches the pre-built HTML, and saved values are applied straight afterwards.
 */
export function useSaved<T>(key: string, defaults: T, restore: (stored: unknown) => T) {
  const [value, setValue] = useState<T>(defaults)
  const ready = useRef(false)
  const initial = useRef({ defaults, restore })

  useEffect(() => {
    const { defaults: start, restore: read } = initial.current
    const stored = readStored(key)
    if (stored !== undefined) setValue(read(stored))
    ready.current = true
    return onStorageCleared(() => setValue(start))
  }, [key])

  const update = useCallback(
    (change: Partial<T> | ((current: T) => T)) => {
      setValue((current) => {
        const next = typeof change === 'function' ? change(current) : { ...current, ...change }
        if (ready.current) writeStored(key, next)
        return next
      })
    },
    [key],
  )

  const reset = useCallback(() => {
    writeStored(key, initial.current.defaults)
    setValue(initial.current.defaults)
  }, [key])

  return [value, update, reset] as const
}

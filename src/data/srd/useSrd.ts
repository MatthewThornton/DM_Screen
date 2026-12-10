import { useEffect, useState } from 'react'

/**
 * Loads one SRD category (pass a loader from ./index, e.g. loadMonsters).
 * Loaders cache their result, so many widgets can share one category.
 */
export function useSrd<T>(load: () => Promise<T>): { data?: T; error?: Error } {
  const [state, setState] = useState<{ data?: T; error?: Error }>({})
  useEffect(() => {
    let live = true
    load().then(
      (data) => live && setState({ data }),
      (error: unknown) => live && setState({ error: error instanceof Error ? error : new Error(String(error)) }),
    )
    return () => {
      live = false
    }
  }, [load])
  return state
}

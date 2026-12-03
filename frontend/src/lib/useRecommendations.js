import { useCallback, useEffect, useState } from 'react'
import { api } from './api'

/**
 * Loads saved recommendation summaries. Aborts on unmount and keeps the last
 * successful list visible while reloading.
 */
export function useRecommendations(limit = 20) {
  const [state, setState] = useState({ status: 'loading', items: [], error: null })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setState((current) => ({
      ...current,
      status: current.items.length ? 'refreshing' : 'loading',
    }))

    api
      .listRecommendations(limit, controller.signal)
      .then((items) => setState({ status: 'ready', items, error: null }))
      .catch((error) => {
        if (error.name === 'AbortError') return
        setState({ status: 'error', items: [], error })
      })

    return () => controller.abort()
  }, [limit, attempt])

  const reload = useCallback(() => setAttempt((value) => value + 1), [])

  return { ...state, reload }
}

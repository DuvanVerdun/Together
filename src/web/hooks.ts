import { useEffect, useState, useSyncExternalStore } from 'react'
import { toISODate } from '../shared/dates'

/** Today's date, kept correct if the app stays open past midnight. */
export function useToday(): string {
  const [today, setToday] = useState(() => toISODate(new Date()))
  useEffect(() => {
    const check = () => setToday(toISODate(new Date()))
    const timer = setInterval(check, 30_000)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])
  return today
}

export type Screen = 'today' | 'summary'

const onHashChange = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

/** The open screen lives in the address, so reload and the Android back button work. */
export function useScreen(): [Screen, (screen: Screen) => void] {
  const screen = useSyncExternalStore(onHashChange, (): Screen =>
    window.location.hash === '#summary' ? 'summary' : 'today',
  )
  return [
    screen,
    (next) => {
      window.location.hash = next
    },
  ]
}

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia?.(query)
      media?.addEventListener('change', onChange)
      return () => media?.removeEventListener('change', onChange)
    },
    () => window.matchMedia?.(query).matches ?? false,
  )
}

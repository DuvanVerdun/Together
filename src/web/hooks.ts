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

const REFRESH_MS = 60_000

/** Runs now, when you come back to the app, and once a minute while it is visible. */
export function useRefresh(refresh: () => void) {
  useEffect(() => {
    refresh()
    const again = () => {
      if (document.visibilityState === 'visible') refresh()
    }
    document.addEventListener('visibilitychange', again)
    window.addEventListener('focus', again)
    const timer = setInterval(again, REFRESH_MS)
    return () => {
      document.removeEventListener('visibilitychange', again)
      window.removeEventListener('focus', again)
      clearInterval(timer)
    }
  }, [refresh])
}

export const SCREENS = ['today', 'journal', 'summary', 'settings'] as const
export type Screen = (typeof SCREENS)[number]

const onHashChange = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

/** The open screen lives in the address, so reload and the Android back button work. */
export function useScreen(): [Screen, (screen: Screen) => void] {
  const screen = useSyncExternalStore(
    onHashChange,
    (): Screen => SCREENS.find((name) => window.location.hash === `#${name}`) ?? 'today',
  )
  return [
    screen,
    (next) => {
      window.location.hash = next
    },
  ]
}

/** Wide enough for the sidebar. */
export const DESKTOP_QUERY = '(min-width: 900px)'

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

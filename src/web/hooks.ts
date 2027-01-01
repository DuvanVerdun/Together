import { useSyncExternalStore } from 'react'
import { SCREENS, type Screen } from '../client/screens'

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

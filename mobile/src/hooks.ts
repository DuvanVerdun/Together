import { useEffect, useState } from 'react'
import { AppState, BackHandler, Keyboard } from 'react-native'
import { toISODate } from '@shared/dates'

/** Today's date, kept correct if the app stays open past midnight. */
export function useToday(): string {
  const [today, setToday] = useState(() => toISODate(new Date()))
  useEffect(() => {
    const check = () => setToday(toISODate(new Date()))
    const timer = setInterval(check, 30_000)
    const subscription = AppState.addEventListener('change', check)
    return () => {
      clearInterval(timer)
      subscription.remove()
    }
  }, [])
  return today
}

const REFRESH_MS = 60_000

/** Runs now, when you come back to the app, and once a minute while it is open. */
export function useRefresh(refresh: () => void) {
  useEffect(() => {
    refresh()
    const again = () => {
      if (AppState.currentState === 'active') refresh()
    }
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh()
    })
    const timer = setInterval(again, REFRESH_MS)
    return () => {
      subscription.remove()
      clearInterval(timer)
    }
  }, [refresh])
}

export const SCREENS = ['today', 'journal', 'summary', 'settings'] as const
export type Screen = (typeof SCREENS)[number]

/** The open screen. Android's back button returns to Today before it leaves the app. */
export function useScreen(): [Screen, (screen: Screen) => void] {
  const [screen, setScreen] = useState<Screen>('today')
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen === 'today') return false
      setScreen('today')
      return true
    })
    return () => subscription.remove()
  }, [screen])
  return [screen, setScreen]
}

/** Blurs a field when the app goes to the background, so what was typed is saved. */
export function useBlurOnLeave(blur: () => void) {
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') blur()
    })
    return () => subscription.remove()
  }, [blur])
}

/** Whether the on-screen keyboard is open. */
export function useKeyboardOpen(): boolean {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setOpen(true))
    const hide = Keyboard.addListener('keyboardDidHide', () => setOpen(false))
    return () => {
      show.remove()
      hide.remove()
    }
  }, [])
  return open
}

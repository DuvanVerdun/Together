import type { Screen } from '@client/screens'
import { useEffect, useState } from 'react'
import { AppState, BackHandler, Keyboard } from 'react-native'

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

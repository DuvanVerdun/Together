import type { ReactElement } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { render, screen, userEvent, waitFor } from '@testing-library/react-native'
import { PrefsProvider } from '../src/prefs'

/** Renders inside the preferences, which load before anything shows. */
export async function renderUI(ui: ReactElement, language: 'en' | 'es' = 'en') {
  await AsyncStorage.setItem('together.language', language)
  const user = userEvent.setup()
  const view = await render(<PrefsProvider>{ui}</PrefsProvider>)
  await waitFor(() => expect(screen.toJSON()).not.toBeNull())
  return {
    ...view,
    user,
    rerenderUI: (next: ReactElement) => view.rerender(<PrefsProvider>{next}</PrefsProvider>),
  }
}

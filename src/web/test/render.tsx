import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactElement } from 'react'
import { PrefsProvider } from '../prefs'

export function renderUI(ui: ReactElement) {
  return { user: userEvent.setup(), ...render(ui, { wrapper: PrefsProvider }) }
}

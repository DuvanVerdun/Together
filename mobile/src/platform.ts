import { createApi } from '@client/api'
import type { Platform } from '@client/platform'
import { AppState } from 'react-native'
import { API_URL } from './config'

export const api = createApi(API_URL)

/** The phone, for the code both apps share. */
export const platform: Platform = {
  api,
  isOpen: () => AppState.currentState === 'active',
  onReturn(callback) {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') callback()
    })
    return () => subscription.remove()
  },
}

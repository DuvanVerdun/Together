import { createApi } from '../client/api'
import type { Platform } from '../client/platform'

export const api = createApi('')

const isOpen = () => document.visibilityState === 'visible'

/** The browser, for the code both apps share. */
export const platform: Platform = {
  api,
  isOpen,
  onReturn(callback) {
    const onChange = () => {
      if (isOpen()) callback()
    }
    document.addEventListener('visibilitychange', onChange)
    window.addEventListener('focus', onChange)
    return () => {
      document.removeEventListener('visibilitychange', onChange)
      window.removeEventListener('focus', onChange)
    }
  },
}

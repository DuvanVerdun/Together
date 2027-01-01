import type { Color } from '@client/choices'
import { requireOptionalNativeModule } from 'expo'

/** The part of `expo-alternate-app-icons` we use. Its own import crashes in Expo Go. */
interface NativeIcons {
  getAppIconName: () => string | null
  setAlternateAppIcon: (name: string | null) => Promise<string | null>
}

export interface AppIconSwitch {
  current: () => Color
  /** Changes the icon on the home screen. Gives the one Android shows afterwards. */
  use: (color: Color) => Promise<Color>
}

/** The name of the pink icon in app.json. Blue is the app's normal icon, which has no name. */
const PINK = 'Pink'

export function createAppIcon(native: NativeIcons): AppIconSwitch {
  const current = () => (native.getAppIconName() === PINK ? 'pink' : 'blue')
  return {
    current,
    async use(color) {
      await native.setAlternateAppIcon(color === 'pink' ? PINK : null)
      return current()
    },
  }
}

const native = requireOptionalNativeModule<NativeIcons>('ExpoAlternateAppIcons')

/** Null where the icon can't change, such as in Expo Go. */
export const appIcon = native && createAppIcon(native)

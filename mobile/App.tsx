import { ApiError, type Session } from '@client/api'
import { useFonts } from 'expo-font'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import * as SystemUI from 'expo-system-ui'
import { useCallback, useEffect, useState } from 'react'
import { View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { Login } from './src/components/Login'
import { Opening } from './src/components/Opening'
import { Shell } from './src/components/Shell'
import { api } from './src/platform'
import { PrefsProvider, usePrefs } from './src/prefs'
import { Wash } from './src/Wash'

/** Only the weights the app draws, so the install stays small. */
const FONTS = {
  Figtree_400Regular: require('@expo-google-fonts/figtree/400Regular/Figtree_400Regular.ttf'),
  Figtree_500Medium: require('@expo-google-fonts/figtree/500Medium/Figtree_500Medium.ttf'),
  Figtree_600SemiBold: require('@expo-google-fonts/figtree/600SemiBold/Figtree_600SemiBold.ttf'),
  Figtree_700Bold: require('@expo-google-fonts/figtree/700Bold/Figtree_700Bold.ttf'),
  EBGaramond_400Regular: require('@expo-google-fonts/eb-garamond/400Regular/EBGaramond_400Regular.ttf'),
  EBGaramond_500Medium: require('@expo-google-fonts/eb-garamond/500Medium/EBGaramond_500Medium.ttf'),
}

/** The loading screen hides it, once it can draw the same logo. */
void SplashScreen.preventAutoHideAsync()

/** `undefined` while checking, `null` when signed out. */
type SessionState = Session | null | undefined

function Root() {
  const { theme, setDefaultColor } = usePrefs()
  const [session, setSession] = useState<SessionState>(undefined)
  const [offline, setOffline] = useState(false)
  const [opening, setOpening] = useState(true)
  const finishOpening = useCallback(() => setOpening(false), [])

  const check = useCallback(() => {
    setOffline(false)
    api.session().then(
      (found) => {
        setDefaultColor(found.me.defaultColor)
        setSession(found)
      },
      (cause) => {
        if (cause instanceof ApiError && cause.status === 401) setSession(null)
        else setOffline(true)
      },
    )
  }, [setDefaultColor])

  useEffect(() => {
    api.setSignedOutHandler(() => setSession(null))
    check()
  }, [check])

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(theme.bg)
  }, [theme.bg])

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <StatusBar style={theme.bars} />
      {/* The app loads under the cover, so it is ready when the cover goes. */}
      <View
        style={{ flex: 1 }}
        importantForAccessibility={opening ? 'no-hide-descendants' : 'auto'}
      >
        {!session && <Wash />}
        {session && (
          <Shell session={session} covered={opening} onSignedOut={() => setSession(null)} />
        )}
        {session === null && <Login onSignedIn={check} />}
      </View>
      {opening && (
        <Opening
          ready={session !== undefined}
          offline={offline}
          onRetry={check}
          onDone={finishOpening}
        />
      )}
    </View>
  )
}

export default function App() {
  const [ready] = useFonts(FONTS)

  if (!ready) return null
  return (
    <SafeAreaProvider>
      <PrefsProvider>
        <Root />
      </PrefsProvider>
    </SafeAreaProvider>
  )
}

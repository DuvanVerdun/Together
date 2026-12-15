import { useCallback, useEffect, useState } from 'react'
import { View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import { useFonts } from 'expo-font'
import * as SplashScreen from 'expo-splash-screen'
import * as SystemUI from 'expo-system-ui'
import { api, ApiError, setSignedOutHandler, type Session } from './src/api'
import { Brand } from './src/components/Brand'
import { Login } from './src/components/Login'
import { Shell } from './src/components/Shell'
import { PrefsProvider, usePrefs } from './src/prefs'
import { Primary, Text } from './src/ui'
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

SplashScreen.preventAutoHideAsync()

/** `undefined` while checking, `null` when signed out. */
type SessionState = Session | null | undefined

function Root() {
  const { t, theme, setDefaultColor } = usePrefs()
  const [session, setSession] = useState<SessionState>(undefined)
  const [offline, setOffline] = useState(false)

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
    setSignedOutHandler(() => setSession(null))
    check()
  }, [check])

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(theme.bg)
  }, [theme.bg])

  let screen
  if (session) screen = <Shell session={session} onSignedOut={() => setSession(null)} />
  else if (session === null) screen = <Login onSignedIn={check} />
  else {
    screen = (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
        <Brand size={40} />
        {offline ? (
          <>
            <Text>{t.noConnection}</Text>
            <Primary label={t.retry} onPress={check} />
          </>
        ) : (
          <Text tone="muted">{t.loading}</Text>
        )}
      </View>
    )
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <StatusBar style={theme.bars} />
      {!session && <Wash />}
      {screen}
    </View>
  )
}

export default function App() {
  const [ready] = useFonts(FONTS)

  useEffect(() => {
    if (ready) SplashScreen.hideAsync()
  }, [ready])

  if (!ready) return null
  return (
    <SafeAreaProvider>
      <PrefsProvider>
        <Root />
      </PrefsProvider>
    </SafeAreaProvider>
  )
}

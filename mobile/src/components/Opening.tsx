import { FADE_MS, LOGO_MS, NAME_MS, OPENING_MS } from '@shared/opening'
import * as SplashScreen from 'expo-splash-screen'
import { useEffect, useState } from 'react'
import { Animated, Easing, StyleSheet, useAnimatedValue, View } from 'react-native'
import { Logo } from '../Logo'
import { usePrefs } from '../prefs'
import { Primary, Text } from '../ui'
import { Wash } from '../Wash'

/** The same size and place as the phone's own splash (`imageWidth` in app.json), so the logo does not jump. */
const LOGO_SIZE = 132
const NAME_SIZE = 50
/** How far from the middle each one ends. */
const LOGO_UP = -32
const NAME_DOWN = 67

interface Props {
  /** The app underneath knows who is signed in. */
  ready: boolean
  offline: boolean
  onRetry: () => void
  onDone: () => void
}

/** The loading screen: the logo alone, then the name under it. Covers the app until it is ready. */
export function Opening({ ready, offline, onRetry, onDone }: Props) {
  const { t, theme, reducedMotion } = usePrefs()
  const name = useAnimatedValue(reducedMotion ? 1 : 0)
  const cover = useAnimatedValue(1)
  const [played, setPlayed] = useState(false)
  const leaving = played && ready

  useEffect(() => {
    void SplashScreen.hideAsync()
    const entrance = Animated.timing(name, {
      toValue: 1,
      delay: LOGO_MS,
      duration: NAME_MS,
      easing: Easing.bezier(0.3, 0, 0.1, 1),
      useNativeDriver: true,
    })
    entrance.start()
    const timer = setTimeout(() => setPlayed(true), OPENING_MS)
    return () => {
      entrance.stop()
      clearTimeout(timer)
    }
  }, [name])

  useEffect(() => {
    if (!leaving) return
    Animated.timing(cover, { toValue: 0, duration: FADE_MS, useNativeDriver: true }).start()
    const timer = setTimeout(onDone, FADE_MS)
    return () => clearTimeout(timer)
  }, [leaving, cover, onDone])

  const move = (from: number, to: number) => ({
    transform: [{ translateY: name.interpolate({ inputRange: [0, 1], outputRange: [from, to] }) }],
  })

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: theme.bg, opacity: cover }]}>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: name }]}>
        <Wash />
      </Animated.View>
      <Animated.View style={[styles.middle, move(0, LOGO_UP)]}>
        <Logo color={theme.accent} size={LOGO_SIZE} />
      </Animated.View>
      <Animated.View style={[styles.middle, { opacity: name }, move(NAME_DOWN + 10, NAME_DOWN)]}>
        <Text display weight={500} size={NAME_SIZE}>
          Together
        </Text>
      </Animated.View>
      {played && offline && (
        <View accessibilityRole="alert" style={[styles.middle, { top: 340, gap: 12 }]}>
          <Text>{t.noConnection}</Text>
          <Primary label={t.retry} onPress={onRetry} />
        </View>
      )}
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  middle: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
})

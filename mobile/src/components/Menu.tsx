import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  StyleSheet,
  View,
  useAnimatedValue,
  useWindowDimensions,
  type HostInstance,
} from 'react-native'
import type { IconName } from '../Icon'
import { usePrefs } from '../prefs'
import { GhostIcon } from '../ui'

interface Props {
  icon: IconName
  label: string
  disabled?: boolean
  /** Drawn in the accent color. */
  active?: boolean
  /** A circle with a soft background. */
  round?: boolean
  children: (close: () => void) => ReactNode
}

function move(progress: Animated.Value, toValue: 0 | 1, duration: number, onEnd?: () => void) {
  Animated.timing(progress, {
    toValue,
    duration,
    easing: Easing.inOut(Easing.ease),
    useNativeDriver: true,
  }).start(({ finished }) => finished && onEnd?.())
}

/** A small panel behind one icon button. It closes with the back button or a tap anywhere else. */
export function Menu({ children, ...button }: Props) {
  const { t, theme, reducedMotion } = usePrefs()
  const { width } = useWindowDimensions()
  const anchor = useRef<HostInstance>(null)
  const [place, setPlace] = useState<{ top: number; right: number } | null>(null)
  /** 0 is shut, 1 is open. */
  const progress = useAnimatedValue(0)

  const duration = reducedMotion ? 0 : 150

  const close = () => move(progress, 0, duration, () => setPlace(null))

  useEffect(() => {
    if (place) move(progress, 1, duration)
  }, [place, progress, duration])

  function open() {
    anchor.current?.measureInWindow((x, y, w, h) =>
      setPlace({ top: y + h + 6, right: width - (x + w) }),
    )
  }

  return (
    <View ref={anchor} collapsable={false}>
      <GhostIcon {...button} size={20} onPress={open} />
      <Modal transparent animationType="none" visible={place !== null} onRequestClose={close}>
        <Pressable accessibilityLabel={t.close} style={StyleSheet.absoluteFill} onPress={close} />
        {place && (
          <Animated.View
            style={{
              position: 'absolute',
              top: place.top,
              right: place.right,
              width: 230,
              padding: 6,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: theme.line,
              backgroundColor: theme.bg,
              elevation: 8,
              opacity: progress,
              transformOrigin: 'top right',
              transform: [
                { translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) },
                { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [-12, 0] }) },
                { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) },
              ],
            }}
          >
            {children(close)}
          </Animated.View>
        )}
      </Modal>
    </View>
  )
}

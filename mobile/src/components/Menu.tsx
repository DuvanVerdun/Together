import { useRef, useState, type ReactNode } from 'react'
import { Modal, Pressable, StyleSheet, View, useWindowDimensions, type HostInstance } from 'react-native'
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

/** A small panel behind one icon button. It closes with the back button or a tap anywhere else. */
export function Menu({ children, ...button }: Props) {
  const { t, theme } = usePrefs()
  const { width } = useWindowDimensions()
  const anchor = useRef<HostInstance>(null)
  const [place, setPlace] = useState<{ top: number; right: number } | null>(null)
  const close = () => setPlace(null)

  function open() {
    anchor.current?.measureInWindow((x, y, w, h) => setPlace({ top: y + h + 6, right: width - (x + w) }))
  }

  return (
    <View ref={anchor} collapsable={false}>
      <GhostIcon {...button} size={20} onPress={open} />
      <Modal transparent animationType="fade" visible={place !== null} onRequestClose={close}>
        <Pressable accessibilityLabel={t.close} style={StyleSheet.absoluteFill} onPress={close} />
        {place && (
          <View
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
            }}
          >
            {children(close)}
          </View>
        )}
      </Modal>
    </View>
  )
}

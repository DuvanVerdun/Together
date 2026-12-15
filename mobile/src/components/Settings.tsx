import { useRef, useState } from 'react'
import { Modal, Pressable, StyleSheet, View, useWindowDimensions, type HostInstance } from 'react-native'
import { Icon, type IconName } from '../Icon'
import { usePrefs } from '../prefs'
import { GhostIcon, Tap, Text } from '../ui'

interface Props {
  onSignOut?: () => void
}

/** The settings behind one button: mode, color, language and sign out. */
export function SettingsMenu({ onSignOut }: Props) {
  const { mode, color, theme, t, toggleMode, toggleColor, toggleLanguage } = usePrefs()
  const { width } = useWindowDimensions()
  const anchor = useRef<HostInstance>(null)
  const [place, setPlace] = useState<{ top: number; right: number } | null>(null)

  function open() {
    anchor.current?.measureInWindow((x, y, w, h) => setPlace({ top: y + h + 6, right: width - (x + w) }))
  }

  const row = (icon: IconName, label: string, value: string, onPress: () => void, close = false) => (
    <Tap
      accessibilityRole="button"
      onPress={() => {
        onPress()
        if (close) setPlace(null)
      }}
      style={{ minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, borderRadius: 14 }}
    >
      <Icon name={icon} size={18} color={theme.text} />
      <Text>{label}</Text>
      <Text tone="muted" style={{ marginLeft: 'auto' }}>
        {value}
      </Text>
    </Tap>
  )

  return (
    <View ref={anchor} collapsable={false}>
      <GhostIcon icon="settings" label={t.settings} size={20} onPress={open} />
      <Modal transparent animationType="fade" visible={place !== null} onRequestClose={() => setPlace(null)}>
        <Pressable accessibilityLabel={t.close} style={StyleSheet.absoluteFill} onPress={() => setPlace(null)} />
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
            {row(mode === 'dark' ? 'moon' : 'sun', t.mode, t[mode], toggleMode)}
            {row('flower', t.color, t[color], toggleColor)}
            {row('globe', t.language, t.languageName, toggleLanguage)}
            {onSignOut && row('signOut', t.signOut, '', onSignOut, true)}
          </View>
        )}
      </Modal>
    </View>
  )
}

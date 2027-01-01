import { Icon, type IconName } from '../Icon'
import { usePrefs } from '../prefs'
import { Tap, Text } from '../ui'
import { Menu } from './Menu'

interface Props {
  onSignOut?: () => void
}

/** The settings behind one button: mode, color, language and sign out. */
export function SettingsMenu({ onSignOut }: Props) {
  const { mode, color, theme, t, toggleMode, toggleColor, toggleLanguage } = usePrefs()

  const row = (icon: IconName, label: string, value: string, onPress: () => void) => (
    <Tap
      accessibilityRole="button"
      onPress={onPress}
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
    <Menu icon="settings" label={t.settings}>
      {(close) => (
        <>
          {row(mode === 'dark' ? 'moon' : 'sun', t.mode, t[mode], toggleMode)}
          {row('flower', t.color, t[color], toggleColor)}
          {row('globe', t.language, t.languageName, toggleLanguage)}
          {onSignOut &&
            row('signOut', t.signOut, '', () => {
              onSignOut()
              close()
            })}
        </>
      )}
    </Menu>
  )
}

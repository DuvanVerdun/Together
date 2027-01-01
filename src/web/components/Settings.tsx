import { Icon, type IconName } from '../Icon'
import { usePrefs } from '../prefs'
import { Menu } from './Menu'

interface Props {
  onSignOut?: () => void
}

export function Settings({ onSignOut }: Props) {
  const { mode, color, t, toggleMode, toggleColor, toggleLanguage } = usePrefs()
  const row = (icon: IconName, label: string, value: string, onClick: () => void) => (
    <button className="row" onClick={onClick}>
      <Icon name={icon} size={18} />
      <span>{label}</span>
      <span className="row-value">{value}</span>
    </button>
  )

  return (
    <div className="settings">
      {row(mode === 'dark' ? 'moon' : 'sun', t.mode, t[mode], toggleMode)}
      {row('flower', t.color, t[color], toggleColor)}
      {row('globe', t.language, t.languageName, toggleLanguage)}
      {onSignOut && row('signOut', t.signOut, '', onSignOut)}
    </div>
  )
}

/** The same settings, tucked behind one button where space is tight. */
export function SettingsMenu({ onSignOut }: Props) {
  const { t } = usePrefs()
  return (
    <Menu icon="settings" label={t.settings}>
      {() => <Settings onSignOut={onSignOut} />}
    </Menu>
  )
}

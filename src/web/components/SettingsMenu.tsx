import { Icon, type IconName } from '../Icon'
import { usePrefs } from '../prefs'
import { Menu } from './Menu'

/** The settings you can change before signing in, behind one button. */
export function SettingsMenu() {
  const { mode, color, t, toggleMode, toggleColor, toggleLanguage } = usePrefs()
  const row = (icon: IconName, label: string, value: string, onClick: () => void) => (
    <button className="row" onClick={onClick}>
      <Icon name={icon} size={18} />
      <span>{label}</span>
      <span className="row-value">{value}</span>
    </button>
  )

  return (
    <Menu icon="settings" label={t.settings}>
      {() => (
        <>
          {row(mode === 'dark' ? 'moon' : 'sun', t.mode, t[mode], toggleMode)}
          {row('flower', t.color, t[color], toggleColor)}
          {row('globe', t.language, t.languageName, toggleLanguage)}
        </>
      )}
    </Menu>
  )
}

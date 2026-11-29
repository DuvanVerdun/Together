// Each row shows the current choice; one tap switches it.
import { useEffect, useState } from 'react'
import { Icon, type IconName } from '../Icon'
import { usePrefs } from '../prefs'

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
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <div className="menu-anchor">
      <button
        className="ghost-icon"
        aria-label={t.settings}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Icon name="settings" />
      </button>
      {open && (
        <>
          <div className="menu-backdrop" onClick={() => setOpen(false)} />
          <div className="menu">
            <Settings onSignOut={onSignOut} />
          </div>
        </>
      )}
    </div>
  )
}

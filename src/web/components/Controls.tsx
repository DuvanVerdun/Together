import { usePrefs, type Theme } from '../prefs'

const THEME_ICONS: Record<Theme, string> = { light: '☀️', dark: '🌙', pink: '🌸' }

/** One tap changes the theme; one tap changes the language. */
export function Controls({ onSignOut }: { onSignOut?: () => void }) {
  const { theme, language, t, cycleTheme, toggleLanguage } = usePrefs()
  return (
    <div className="controls">
      <button className="icon-button" onClick={cycleTheme} aria-label={t.changeTheme} title={t.changeTheme}>
        {THEME_ICONS[theme]}
      </button>
      <button
        className="icon-button language"
        onClick={toggleLanguage}
        aria-label={t.changeLanguage}
        title={t.changeLanguage}
      >
        {language.toUpperCase()}
      </button>
      {onSignOut && (
        <button className="icon-button" onClick={onSignOut} aria-label={t.signOut} title={t.signOut}>
          ⏻
        </button>
      )}
    </div>
  )
}

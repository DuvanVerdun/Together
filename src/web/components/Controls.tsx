import { Icon } from '../Icon'
import { usePrefs } from '../prefs'

/** One tap changes light/dark, the color or the language. */
export function Controls({ onSignOut }: { onSignOut?: () => void }) {
  const { mode, language, t, toggleMode, toggleColor, toggleLanguage } = usePrefs()
  return (
    <div className="controls">
      <button className="icon-button" onClick={toggleMode} aria-label={t.changeMode} title={t.changeMode}>
        <Icon name={mode === 'dark' ? 'moon' : 'sun'} />
      </button>
      <button className="icon-button" onClick={toggleColor} aria-label={t.changeColor} title={t.changeColor}>
        <Icon name="flower" />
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
          <Icon name="signOut" />
        </button>
      )}
    </div>
  )
}

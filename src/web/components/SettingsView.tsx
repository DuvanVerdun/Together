import type { ReactNode } from 'react'
import { COLORS, LANGUAGES, MODES } from '../../client/choices'
import { dictionaries } from '../../client/i18n'
import type { PublicUser } from '../../shared/day'
import { AVATARS } from '../avatars'
import { Icon, type IconName } from '../Icon'
import { Logo } from '../Logo'
import { usePrefs } from '../prefs'

interface ChoiceProps<T extends string> {
  icon: IconName
  title: string
  options: readonly T[]
  current: T
  /** There are always two options, so picking the other one is a toggle. */
  onToggle: () => void
  children: (option: T) => ReactNode
}

/** One setting as a card, with both options in sight. */
function Choice<T extends string>({
  icon,
  title,
  options,
  current,
  onToggle,
  children,
}: ChoiceProps<T>) {
  return (
    <section className="card" aria-label={title}>
      <header>
        <span className="badge">
          <Icon name={icon} />
        </span>
        <h2>{title}</h2>
      </header>
      <div className="options">
        {options.map((option) => (
          <button
            key={option}
            aria-pressed={option === current}
            onClick={() => option !== current && onToggle()}
          >
            {children(option)}
          </button>
        ))}
      </div>
    </section>
  )
}

/** The settings screen: mode, color, language and your account. */
export function SettingsView({ me, onSignOut }: { me: PublicUser; onSignOut: () => void }) {
  const { mode, color, language, t, toggleMode, toggleColor, toggleLanguage } = usePrefs()
  return (
    <div className="settings-view">
      <Choice
        icon={mode === 'dark' ? 'moon' : 'sun'}
        title={t.mode}
        options={MODES}
        current={mode}
        onToggle={toggleMode}
      >
        {(option) => (
          <>
            <span className="mode-preview" data-preview={option} aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            {t[option]}
          </>
        )}
      </Choice>
      <Choice icon="flower" title={t.color} options={COLORS} current={color} onToggle={toggleColor}>
        {(option) => (
          <>
            <span className="color-preview" data-preview={option}>
              <Logo />
            </span>
            {t[option]}
          </>
        )}
      </Choice>
      <Choice
        icon="globe"
        title={t.language}
        options={LANGUAGES}
        current={language}
        onToggle={toggleLanguage}
      >
        {(option) => <span lang={option}>{dictionaries[option].languageName}</span>}
      </Choice>
      <section className="card account">
        <img src={AVATARS[me.id]} alt="" />
        <strong>{me.name}</strong>
        <button onClick={onSignOut}>
          <Icon name="signOut" size={18} />
          {t.signOut}
        </button>
      </section>
    </div>
  )
}

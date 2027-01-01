import {
  COLORS,
  COLOR_KEY,
  DEFAULT_COLOR_KEY,
  LANGUAGES,
  LANGUAGE_KEY,
  MODES,
  MODE_KEY,
  other,
  pick,
  type Color,
  type Language,
  type Mode,
} from '@client/choices'
import { dictionaries, type Dictionary } from '@client/i18n'
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { AccessibilityInfo, useColorScheme } from 'react-native'
import { storage } from './storage'
import { themeFor, type Theme } from './theme'

interface Prefs {
  mode: Mode
  color: Color
  language: Language
  theme: Theme
  t: Dictionary
  /** The phone asks for no animations. */
  reducedMotion: boolean
  toggleMode: () => void
  toggleColor: () => void
  toggleLanguage: () => void
  /** The signed-in person's favorite color, used until they pick one. */
  setDefaultColor: (color: Color) => void
}

const PrefsContext = createContext<Prefs | null>(null)

function phoneLanguage(): Language {
  const locale = Intl.DateTimeFormat().resolvedOptions().locale
  return locale.startsWith('es') ? 'es' : 'en'
}

/** Light or dark, blue or pink and the language. Saved on this phone. */
export function PrefsProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme() === 'dark' ? 'dark' : 'light'
  const [loaded, setLoaded] = useState(false)
  const [chosenMode, setMode] = useState<Mode | null>(null)
  const [chosenColor, setColor] = useState<Color | null>(null)
  const [defaultColor, setDefaultColor] = useState<Color>('blue')
  const [reducedMotion, setReducedMotion] = useState(false)
  const [language, setLanguage] = useState<Language>(phoneLanguage)

  useEffect(() => {
    void Promise.all([
      storage.get(MODE_KEY),
      storage.get(COLOR_KEY),
      storage.get(LANGUAGE_KEY),
      storage.get(DEFAULT_COLOR_KEY),
      AccessibilityInfo.isReduceMotionEnabled(),
    ]).then(([mode, color, saved, own, reduced]) => {
      setMode(pick(mode, MODES))
      setColor(pick(color, COLORS))
      setLanguage(pick(saved, LANGUAGES) ?? phoneLanguage())
      setDefaultColor(pick(own, COLORS) ?? 'blue')
      setReducedMotion(reduced)
      setLoaded(true)
    })
  }, [])

  const rememberDefaultColor = useCallback((next: Color) => {
    void storage.set(DEFAULT_COLOR_KEY, next)
    setDefaultColor(next)
  }, [])

  if (!loaded) return null

  const mode = chosenMode ?? system
  const color = chosenColor ?? defaultColor

  function choose<T extends string>(key: string, set: (value: T) => void, value: T) {
    void storage.set(key, value)
    set(value)
  }

  const value: Prefs = {
    mode,
    color,
    language,
    theme: themeFor(color, mode),
    t: dictionaries[language],
    reducedMotion,
    toggleMode: () => choose(MODE_KEY, setMode, other(MODES, mode)),
    toggleColor: () => choose(COLOR_KEY, setColor, other(COLORS, color)),
    toggleLanguage: () => choose(LANGUAGE_KEY, setLanguage, other(LANGUAGES, language)),
    setDefaultColor: rememberDefaultColor,
  }
  return <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>
}

export function usePrefs(): Prefs {
  const prefs = useContext(PrefsContext)
  if (!prefs) throw new Error('usePrefs needs PrefsProvider')
  return prefs
}

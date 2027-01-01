import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { useColorScheme } from 'react-native'
import { dictionaries, type Dictionary, type Language } from '@web/i18n'
import { storage } from './storage'
import { themeFor, type Color, type Mode, type Theme } from './theme'

export const MODES = ['light', 'dark'] as const
export const COLORS = ['blue', 'pink'] as const
export const LANGUAGES = ['en', 'es'] as const

const MODE_KEY = 'together.mode'
const COLOR_KEY = 'together.color'
const LANGUAGE_KEY = 'together.language'
/** The signed-in person's own color, so the next loading screen starts with it. */
const DEFAULT_COLOR_KEY = 'together.defaultColor'

interface Prefs {
  mode: Mode
  color: Color
  language: Language
  theme: Theme
  t: Dictionary
  toggleMode: () => void
  toggleColor: () => void
  toggleLanguage: () => void
  /** The signed-in person's favorite color, used until they pick one. */
  setDefaultColor: (color: Color) => void
}

const PrefsContext = createContext<Prefs | null>(null)

const pick = <T extends string>(value: string | null, allowed: readonly T[]): T | null =>
  allowed.find((option) => option === value) ?? null

const other = <T,>([first, second]: readonly [T, T], current: T) =>
  current === first ? second : first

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
  const [language, setLanguage] = useState<Language>(phoneLanguage)

  useEffect(() => {
    Promise.all([
      storage.get(MODE_KEY),
      storage.get(COLOR_KEY),
      storage.get(LANGUAGE_KEY),
      storage.get(DEFAULT_COLOR_KEY),
    ]).then(([mode, color, saved, own]) => {
      setMode(pick(mode, MODES))
      setColor(pick(color, COLORS))
      setLanguage(pick(saved, LANGUAGES) ?? phoneLanguage())
      setDefaultColor(pick(own, COLORS) ?? 'blue')
      setLoaded(true)
    })
  }, [])

  const rememberDefaultColor = useCallback((next: Color) => {
    storage.set(DEFAULT_COLOR_KEY, next)
    setDefaultColor(next)
  }, [])

  if (!loaded) return null

  const mode = chosenMode ?? system
  const color = chosenColor ?? defaultColor

  function choose<T extends string>(key: string, set: (value: T) => void, value: T) {
    storage.set(key, value)
    set(value)
  }

  const value: Prefs = {
    mode,
    color,
    language,
    theme: themeFor(color, mode),
    t: dictionaries[language],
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

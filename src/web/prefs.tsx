import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { dictionaries, type Dictionary, type Language } from './i18n'

export const MODES = ['light', 'dark'] as const
export const COLORS = ['blue', 'pink'] as const
export const LANGUAGES = ['en', 'es'] as const
export type Mode = (typeof MODES)[number]
export type Color = (typeof COLORS)[number]

const MODE_KEY = 'together.mode'
const COLOR_KEY = 'together.color'
const LANGUAGE_KEY = 'together.language'
/** The signed-in person's own color, so the next loading screen starts with it. */
const DEFAULT_COLOR_KEY = 'together.defaultColor'
/** Phone status bar colors. Match `--bg` in styles.css. */
const BAR_COLORS: Record<Color, Record<Mode, string>> = {
  blue: { light: '#f7f7f5', dark: '#0e0e10' },
  pink: { light: '#fcf5f8', dark: '#140c10' },
}

interface Prefs {
  mode: Mode
  color: Color
  language: Language
  t: Dictionary
  toggleMode: () => void
  toggleColor: () => void
  toggleLanguage: () => void
  /** The signed-in person's favorite color, used until they pick one. */
  setDefaultColor: (color: Color) => void
}

const PrefsContext = createContext<Prefs | null>(null)

function systemMode(): Mode {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function saved<T extends string>(key: string, allowed: readonly T[]): T | null {
  const value = localStorage.getItem(key)
  return allowed.find((option) => option === value) ?? null
}

const other = <T,>([first, second]: readonly [T, T], current: T) =>
  current === first ? second : first

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [chosenMode, setMode] = useState(() => saved(MODE_KEY, MODES))
  const [chosenColor, setColor] = useState(() => saved(COLOR_KEY, COLORS))
  const [defaultColor, setDefaultColor] = useState(() => saved(DEFAULT_COLOR_KEY, COLORS) ?? 'blue')
  const [language, setLanguage] = useState<Language>(
    () => saved(LANGUAGE_KEY, LANGUAGES) ?? (navigator.language.startsWith('es') ? 'es' : 'en'),
  )
  const mode = chosenMode ?? systemMode()
  const color = chosenColor ?? defaultColor

  useEffect(() => {
    Object.assign(document.documentElement.dataset, { mode, color })
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', BAR_COLORS[color][mode])
    document
      .querySelector('link[rel="icon"]')
      ?.setAttribute('href', `/icons/${color}-${mode}.svg?v=2`)
  }, [mode, color])

  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  function choose<T extends string>(key: string, set: (value: T) => void, value: T) {
    localStorage.setItem(key, value)
    set(value)
  }

  const rememberDefaultColor = useCallback((next: Color) => {
    localStorage.setItem(DEFAULT_COLOR_KEY, next)
    setDefaultColor(next)
  }, [])

  const value: Prefs = {
    mode,
    color,
    language,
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

// Theme and language: saved on each device, no server involved.
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { dictionaries, type Dictionary, type Language } from './i18n'

export const THEMES = ['light', 'dark', 'pink'] as const
export type Theme = (typeof THEMES)[number]

const THEME_KEY = 'accpal.theme'
const LANGUAGE_KEY = 'accpal.language'
// Colors of the phone's status bar; match --bg in styles.css.
const BAR_COLORS: Record<Theme, string> = { light: '#f5f5f2', dark: '#101012', pink: '#fff0f6' }

interface Prefs {
  theme: Theme
  language: Language
  t: Dictionary
  cycleTheme: () => void
  toggleLanguage: () => void
  /** The signed-in person's favorite theme, used until they pick one. */
  setDefaultTheme: (theme: Theme | null) => void
}

const PrefsContext = createContext<Prefs | null>(null)

function systemTheme(): Theme {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function savedTheme(): Theme | null {
  const value = localStorage.getItem(THEME_KEY)
  return THEMES.find((theme) => theme === value) ?? null
}

function initialLanguage(): Language {
  const saved = localStorage.getItem(LANGUAGE_KEY)
  if (saved === 'en' || saved === 'es') return saved
  return navigator.language.startsWith('es') ? 'es' : 'en'
}

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [chosen, setChosen] = useState(savedTheme)
  const [fallback, setDefaultTheme] = useState<Theme | null>(null)
  const [language, setLanguage] = useState(initialLanguage)
  const theme = chosen ?? fallback ?? systemTheme()

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR_COLORS[theme])
  }, [theme])

  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  const cycleTheme = () => {
    const next = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length]!
    localStorage.setItem(THEME_KEY, next)
    setChosen(next)
  }

  const toggleLanguage = () => {
    const next = language === 'en' ? 'es' : 'en'
    localStorage.setItem(LANGUAGE_KEY, next)
    setLanguage(next)
  }

  const value = {
    theme,
    language,
    t: dictionaries[language],
    cycleTheme,
    toggleLanguage,
    setDefaultTheme,
  }
  return <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>
}

export function usePrefs(): Prefs {
  const prefs = useContext(PrefsContext)
  if (!prefs) throw new Error('usePrefs needs PrefsProvider')
  return prefs
}

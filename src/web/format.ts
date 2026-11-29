import type { Language } from './i18n'

const locales: Record<Language, string> = { en: 'en-US', es: 'es-US' }

export function formatDate(
  iso: string,
  language: Language,
  options: Intl.DateTimeFormatOptions,
): string {
  return new Intl.DateTimeFormat(locales[language], { ...options, timeZone: 'UTC' }).format(
    new Date(`${iso}T00:00:00Z`),
  )
}

/** "23:00" -> "11:00 PM" */
export function formatClock(clock: string, language: Language): string {
  return new Intl.DateTimeFormat(locales[language], {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  }).format(new Date(`1970-01-01T${clock}:00Z`))
}

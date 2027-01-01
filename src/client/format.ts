import type { Language } from './choices'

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

/** "ene" -> "Ene". Spanish writes days and months in lower case. */
export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** "Friday, January 1", or "Fri, Jan 1" where only one short line fits. */
export function formatDayTitle(iso: string, language: Language, short = false): string {
  const name = short ? 'short' : 'long'
  const title = formatDate(iso, language, { weekday: name, month: name, day: 'numeric' })
  return short ? title.replace(' de ', ' ') : title
}

/** "23:00" -> "11:00 PM" */
export function formatClock(clock: string, language: Language): string {
  return new Intl.DateTimeFormat(locales[language], {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  }).format(new Date(`1970-01-01T${clock}:00Z`))
}

/** The hours of a day, as the edge of a chart shows them: "6 AM". */
export function formatHour(hour: number, language: Language): string {
  return new Intl.DateTimeFormat(language, { hour: 'numeric', timeZone: 'UTC' }).format(
    new Date(Date.UTC(1970, 0, 1, hour % 24)),
  )
}

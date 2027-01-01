import { z } from 'zod'
import { addDays } from './dates'
import { readJson } from './json'
import { dayOn, isPerfect, type DaysByDate } from './stats'

/** Your perfect days among today and yesterday: days often end after midnight. */
export function recentPerfectDays(days: DaysByDate, today: string): string[] {
  return [addDays(today, -1), today].filter((date) => isPerfect(dayOn(days, date)))
}

/** What to save once these dates are celebrated, or null if all of them already were. */
export function markCelebrated(saved: string | null, dates: string[]): string | null {
  const seen = readJson(saved, z.array(z.string())) ?? []
  const fresh = dates.filter((date) => !seen.includes(date))
  return fresh.length > 0 ? JSON.stringify([...seen, ...fresh].slice(-2)) : null
}

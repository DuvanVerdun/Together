import { addDays } from './dates'
import { JOURNAL_ITEM_MAX_LENGTH, JOURNAL_MAX_ITEMS, type Day, type Journal } from './day'

/** Trims every entry and drops the blank ones, as they are saved. */
export function cleanEntries(list: readonly string[]): string[] {
  return list
    .map((text) => text.trim().slice(0, JOURNAL_ITEM_MAX_LENGTH))
    .filter(Boolean)
    .slice(0, JOURNAL_MAX_ITEMS)
}

export function sameEntries(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((item, i) => item === b[i])
}

/** The lines to write on: the saved entries, or one empty line. */
export function entryRows(entries: string[]): string[] {
  return entries.length > 0 ? entries : ['']
}

/** Whether anything was written on this day, in either list. */
export function hasEntries(day: Day): boolean {
  return day.gratitude.length > 0 || day.wins.length > 0
}

/** How many entries a day has in one list, or in both. */
export function entryCount(day: Day, kind?: Journal): number {
  return kind ? day[kind].length : day.gratitude.length + day.wins.length
}

/** 0 for an empty day, then 1, 2 and 3 for three or more: the shade of a dot. */
export function journalLevel(count: number): 0 | 1 | 2 | 3 {
  if (count >= 3) return 3
  return count === 2 ? 2 : count === 1 ? 1 : 0
}

export interface JournalTally {
  /** Everything written. */
  entries: number
  /** Days with at least one entry. */
  days: number
  /** The day with the most entries. */
  best: { date: string; count: number } | null
}

export function tallyJournal(days: Day[], kind: Journal): JournalTally {
  let best: JournalTally['best'] = null
  for (const day of days) {
    const count = day[kind].length
    if (count > (best?.count ?? 0)) best = { date: day.date, count }
  }
  return {
    entries: days.reduce((total, day) => total + day[kind].length, 0),
    days: days.filter((day) => day[kind].length > 0).length,
    best,
  }
}

/** How many of these days came since the first entry, that day included. */
export function daysSinceFirstEntry(days: Day[], kind: Journal): number {
  const first = days.findIndex((day) => day[kind].length > 0)
  return first < 0 ? 0 : days.length - first
}

/** The last thing written, from the most recent day that has something. */
export function latestEntry(days: Day[], kind: Journal): { date: string; text: string } | null {
  for (let at = days.length - 1; at >= 0; at--) {
    const day = days[at]!
    const text = day[kind].at(-1)
    if (text) return { date: day.date, text }
  }
  return null
}

/** Days when both lists have something. */
export function bothListsDays(days: Day[]): number {
  return days.filter((day) => day.gratitude.length > 0 && day.wins.length > 0).length
}

/** A day older than yesterday in UTC can never be written to: no time zone is that far behind. */
export function isWritableDate(date: string, utcToday: string): boolean {
  return date >= addDays(utcToday, -1) && date <= addDays(utcToday, 1)
}

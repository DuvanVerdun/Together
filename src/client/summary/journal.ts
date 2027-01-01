import { JOURNALS, type Day, type Journal } from '../../shared/day'
import { buckets, previousDays } from '../../shared/insights'
import {
  bothListsDays,
  daysSinceFirstEntry,
  entryCount,
  latestEntry,
  tallyJournal,
} from '../../shared/journal'
import { lastWeeks } from '../../shared/stats'
import type { Dictionary } from '../i18n'
import { CALENDAR_WEEKS, share, type Period, type Share, type ViewProps } from './period'

/** The darkest shade of the calendar. */
const MAX_SHADE = 5

export const journalIcon = (kind: Journal) => (kind === 'wins' ? 'wins' : 'heart')

/** Days to measure a list against: the period, or everything since the first entry. */
const measured = (days: Day[], kind: Journal, allTime: boolean) =>
  allTime ? daysSinceFirstEntry(days, kind) : days.length

/** One list over the period: what was written, on how many days, and the last of it. */
export function journalStats({ days, allTime }: Period, kind: Journal) {
  return {
    ...tallyJournal(days, kind),
    total: measured(days, kind, allTime),
    latest: latestEntry(days, kind),
    byDate: buckets(days, (day) => day[kind].length, allTime),
  }
}

/** Entries more or fewer than in the period before. Null for all time. */
export function journalChange({ days, today, period }: ViewProps, kind: Journal): number | null {
  if (period.allTime) return null
  const before = previousDays(days, today, period.days.length)
  return tallyJournal(period.days, kind).entries - tallyJournal(before, kind).entries
}

/** On how many days each list was written, and both. */
export function journalShares({ days, allTime }: Period, t: Dictionary): Share[] {
  const totals = JOURNALS.map((kind) => measured(days, kind, allTime))
  return [
    ...JOURNALS.map((kind, index) =>
      share({
        key: kind,
        icon: journalIcon(kind),
        name: t.entries.names[kind],
        done: tallyJournal(days, kind).days,
        total: totals[index]!,
      }),
    ),
    share({
      key: 'both',
      icon: 'check',
      name: t.insights.bothLists,
      done: bothListsDays(days),
      total: Math.max(...totals),
    }),
  ]
}

export function journalCalendar({ days, today }: Pick<ViewProps, 'days' | 'today'>) {
  return lastWeeks(days, today, CALENDAR_WEEKS).map((day) => ({
    date: day.date,
    count: Math.min(entryCount(day), MAX_SHADE),
  }))
}

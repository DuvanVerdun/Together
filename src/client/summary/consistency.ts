import { addDays, lastDays } from '../../shared/dates'
import { doneCount } from '../../shared/day'
import {
  habitRates,
  isGoodDay,
  previousDays,
  runs,
  score,
  weekdayAverages,
} from '../../shared/insights'
import { sum } from '../../shared/math'
import { dayOn, lastWeeks } from '../../shared/stats'
import type { Language } from '../choices'
import { formatDate } from '../format'
import type { Dictionary } from '../i18n'
import { CALENDAR_WEEKS, share, type ViewProps } from './period'

/** A single week says little about your weekdays. */
export const PATTERN_WEEKS = 12
/** Any Monday works: only its weekday is shown. */
const A_MONDAY = '2026-01-05'

export function weekdayName(index: number, language: Language, width: 'long' | 'short' | 'narrow') {
  return formatDate(addDays(A_MONDAY, index), language, { weekday: width })
}

/** The habit score of the period, and how it compares with the one before. */
export function habitScore({ days, today, period }: ViewProps, t: Dictionary) {
  const rates = habitRates(period.days, period.allTime)
  const percent = score(rates)
  return {
    percent,
    done: sum(rates.map((rate) => rate.done)),
    total: sum(rates.map((rate) => rate.total)),
    /** Points up or down. Null for all time: there is no period before. */
    change: period.allTime
      ? null
      : percent - score(habitRates(previousDays(days, today, period.days.length), false)),
    habits: rates.map(({ habit, done, total }) =>
      share({ key: habit, icon: habit, name: t.habits[habit], done, total }),
    ),
  }
}

/** The run of good days, and which of the last seven were good. */
export function goodStreak({ days, today, period }: ViewProps) {
  const good = runs(period.history.map(isGoodDay))
  return {
    ...good,
    atBest: good.current > 0 && good.current >= good.longest,
    week: lastDays(today, 7).map((date) => ({ date, good: isGoodDay(dayOn(days, date)) })),
  }
}

/** Habits done on an average Monday, Tuesday and so on, and the best of them. */
export function weekdayPattern({ days, today, period }: ViewProps) {
  const start = period.history[0]!.date
  const averages = weekdayAverages(
    lastWeeks(days, today, PATTERN_WEEKS).filter((day) => day.date >= start),
  ).map((value) => value ?? 0)
  const best = averages.indexOf(Math.max(...averages))
  return { averages, best, hasData: averages[best]! > 0 }
}

export function habitCalendar({ days, today }: ViewProps) {
  return lastWeeks(days, today, CALENDAR_WEEKS).map((day) => ({
    date: day.date,
    count: doneCount(day),
  }))
}

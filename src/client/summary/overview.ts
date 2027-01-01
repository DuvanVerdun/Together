import { HABITS, isDone, type Day, type Habit } from '../../shared/day'
import {
  daysSinceFirst,
  streak,
  tallyPlans,
  type DaysByDate,
  type PlanTally,
  type Summary,
} from '../../shared/stats'
import { formatDuration } from '../../shared/time'
import type { Language } from '../choices'
import { formatClock } from '../format'
import type { Dictionary } from '../i18n'
import type { Period } from './period'

export interface HabitRow {
  habit: Habit
  /** The one number that matters. */
  main: string
  /** A quieter second line. */
  detail?: string
  streak: number
  achieved: number
  /** The days this habit is measured against. */
  total: number
}

function describe(
  habit: Habit,
  stats: Summary,
  total: number,
  t: Dictionary,
  language: Language,
): Pick<HabitRow, 'main' | 'detail'> {
  const { work, sleep, eat, activity, meditation } = stats
  const none = { main: t.noData }
  switch (habit) {
    case 'work':
      return total ? { main: t.daysOf(work.days, total) } : none
    case 'sleep':
      if (sleep.average === null || !sleep.bedtime || !sleep.wakeTime) return none
      return {
        main: t.onAverage(formatDuration(sleep.average)),
        detail: `${formatClock(sleep.bedtime, language)} → ${formatClock(sleep.wakeTime, language)}`,
      }
    case 'eat':
      if (eat.goodPercent === null) return none
      return {
        main: t.healthyShare(eat.goodPercent),
        detail: t.junkAndSkipped(eat.bad, eat.skipped),
      }
    case 'activity':
      return total ? { main: t.daysOf(activity.days, total) } : none
    case 'meditation':
      if (!total) return none
      return {
        main: t.inTotal(formatDuration(meditation.total)),
        detail: t.daysOf(meditation.days, total),
      }
  }
}

export function habitRows(
  all: DaysByDate,
  today: string,
  { stats, allTime }: Period,
  t: Dictionary,
  language: Language,
): HabitRow[] {
  return HABITS.map((habit) => {
    const total = allTime ? daysSinceFirst(stats.days, habit) : stats.dates.length
    return {
      habit,
      ...describe(habit, stats, total, t, language),
      streak: streak(all, habit, today),
      achieved: stats.days.filter((day) => isDone(day, habit)).length,
      total,
    }
  })
}

export function planStatus(day: Day, today: string): 'done' | 'missed' | 'pending' {
  if (day.planDone) return 'done'
  return day.date < today ? 'missed' : 'pending'
}

/** "4 of 6", or a dash while there is nothing to judge. */
export function planScore({ done, total }: PlanTally, t: Dictionary): string {
  return total ? t.outOf(done, total) : '—'
}

/** The days with a plan, newest first. */
export function writtenPlans(days: Day[]): Day[] {
  return days.filter((day) => day.plan).reverse()
}

/** The same plans counted by month: "2026-03". */
export function plansByMonth(written: Day[], today: string): { month: string; tally: PlanTally }[] {
  const months = [...new Set(written.map((day) => day.date.slice(0, 7)))]
  return months.map((month) => ({
    month,
    tally: tallyPlans(
      written.filter((day) => day.date.startsWith(month)),
      today,
    ),
  }))
}

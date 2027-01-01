import type { Day, Habit } from '../../shared/day'
import { history, summarize, type DaysByDate, type Summary } from '../../shared/stats'

export const RANGES = [7, 30, 'all'] as const
export type Range = (typeof RANGES)[number]

export const VIEWS = ['overview', 'consistency', 'rhythm', 'wins'] as const
export type View = (typeof VIEWS)[number]

/** Week columns for all time, as many as the 30 day view has dots. */
export const DOT_WEEKS = 30
export const CALENDAR_WEEKS = 26

/** What every tab of the Summary receives. */
export interface ViewProps {
  days: DaysByDate
  today: string
  period: Period
}

/** The days picked with the range buttons. */
export interface Period {
  allTime: boolean
  days: Day[]
  stats: Summary
  /** Every day since you started, whatever the range. */
  history: Day[]
}

export function periodOf(days: DaysByDate, today: string, range: Range): Period {
  const allTime = range === 'all'
  const all = history(days, today)
  const stats = summarize(days, today, allTime ? all.length : range)
  return { allTime, days: stats.days, stats, history: all }
}

/** The icons the Summary uses for something other than a habit. */
export type SummaryIcon = Habit | 'plan' | 'check' | 'flame' | 'star' | 'heart' | 'wins'

/** One line of a list of strengths: how often something was done. */
export interface Share {
  key: string
  icon: SummaryIcon
  name: string
  done: number
  total: number
  percent: number
}

export function share(row: Omit<Share, 'percent'>): Share {
  return { ...row, percent: row.total ? Math.round((row.done / row.total) * 100) : 0 }
}

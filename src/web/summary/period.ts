import type { Day } from '../../shared/day'
import { history } from '../../shared/insights'
import { daysRecorded, summarize, type DaysByDate, type Summary } from '../../shared/stats'

export type Range = 7 | 30 | 'all'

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
  const stats = summarize(days, today, allTime ? daysRecorded(days, today) : range)
  return { allTime, days: stats.days, stats, history: history(days, today) }
}

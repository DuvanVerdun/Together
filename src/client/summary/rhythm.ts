import { lastDays } from '../../shared/dates'
import type { Day } from '../../shared/day'
import {
  buckets,
  mealMix,
  peakHour,
  previousDays,
  sleepPattern,
  sleepSpans,
  topActivities,
  workByHour,
  workSpans,
  type Bucket,
} from '../../shared/insights'
import { sum } from '../../shared/math'
import { sleepMinutes } from '../../shared/time'
import type { WorkSession } from '../../shared/work'
import type { Language } from '../choices'
import { formatDate } from '../format'
import type { ViewProps } from './period'

const TOP_ACTIVITIES = 4
/** More ticks than this would crowd a chart. */
const MAX_TICKS = 7

/** Sleep and work of the last seven days, as blocks of each day. */
export function weekSpans({ today, period }: ViewProps, sessions: WorkSession[]) {
  const dates = lastDays(today, 7)
  return {
    dates,
    sleep: sleepSpans(period.history.filter((day) => day.date >= dates[0]!)),
    work: workSpans(sessions),
  }
}

const workedIn = (days: Day[]) => sum(days.map((day) => day.workMin))

/** Minutes worked in the period, and at which hours. */
export function workRhythm({ days, today, period }: ViewProps, sessions: WorkSession[]) {
  const worked = workedIn(period.days)
  const hours = workByHour(sessions, period.stats.dates)
  return {
    worked,
    perDay: Math.round(worked / period.days.length),
    /** Null for all time: there is no period before. */
    change: period.allTime
      ? null
      : worked - workedIn(previousDays(days, today, period.days.length)),
    byDate: buckets(period.days, (day) => day.workMin, period.allTime),
    hours,
    peak: peakHour(hours),
  }
}

/** How long you slept each night, or on an average night of each month. */
export function sleepRhythm({ period }: ViewProps) {
  const slept = (day: Day) => (day.sleep ? sleepMinutes(day.sleep.start, day.sleep.end) : 0)
  const nights = buckets(period.days, (day) => (day.sleep ? 1 : 0), period.allTime)
  return {
    ...sleepPattern(period.days),
    byDate: buckets(period.days, slept, period.allTime).map(({ date, value }, index) => ({
      date,
      value: value / (nights[index]!.value || 1),
    })),
  }
}

/** Each meal's ratings, with the share that was healthy. Null if it was never logged. */
export function mealRhythm({ period }: ViewProps) {
  return mealMix(period.days).map((mix) => {
    const logged = mix.good + mix.bad + mix.skipped
    return { ...mix, goodPercent: logged ? Math.round((mix.good / logged) * 100) : null }
  })
}

export function calmRhythm({ period }: ViewProps) {
  return {
    activities: topActivities(period.days, TOP_ACTIVITIES),
    byDate: buckets(period.days, (day) => day.meditationMin, period.allTime),
  }
}

export interface Column {
  key: string
  value: number
  /** Said on hover, where there is a mouse. */
  title: string
  tick: string
}

function tickOf(
  date: string,
  fromEnd: number,
  count: number,
  byMonth: boolean,
  language: Language,
) {
  if (byMonth) {
    const every = Math.ceil(count / MAX_TICKS)
    return fromEnd % every === 0 ? formatDate(date, language, { month: 'short' }) : ''
  }
  if (count <= 7) return formatDate(date, language, { weekday: 'narrow' })
  return fromEnd % 7 === 0 ? formatDate(date, language, { day: 'numeric' }) : ''
}

/**
 * Turns buckets into bars, with a tick every so often so they never crowd. Months from before
 * the first value are left out.
 */
export function toColumns(
  all: Bucket[],
  byMonth: boolean,
  language: Language,
  format: (value: number) => string,
): Column[] {
  const first = byMonth ? all.findIndex((bucket) => bucket.value > 0) : 0
  const values = all.slice(Math.max(first, 0))
  return values.map(({ date, value }, index) => {
    const day = formatDate(date, language, {
      month: 'short',
      ...(byMonth ? { year: 'numeric' } : { day: 'numeric' }),
    })
    return {
      key: date,
      value,
      title: `${day} · ${format(value)}`,
      tick: tickOf(date, values.length - 1 - index, values.length, byMonth, language),
    }
  })
}

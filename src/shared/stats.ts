import { addDays, lastDays } from './dates'
import {
  doneCount,
  emptyDay,
  HABITS,
  isDone,
  MEALS,
  type Day,
  type Habit,
  type LoggedDay,
} from './day'
import { averageClock, sleepMinutes } from './time'

export type DaysByDate = ReadonlyMap<string, Day>

export function indexDays<T extends LoggedDay>(days: T[]): Map<string, T> {
  return new Map(days.map((day) => [day.date, day]))
}

export function dayOn(days: DaysByDate, date: string): Day {
  return days.get(date) ?? emptyDay(date)
}

export function isPerfect(day: Day): boolean {
  return doneCount(day) === HABITS.length
}

/**
 * Consecutive days achieved, ending today. An unfinished today does not break
 * the streak: counting then starts from yesterday.
 */
export function streak(days: DaysByDate, goal: Habit | 'perfect', today: string): number {
  const achieved = (date: string) => {
    const day = dayOn(days, date)
    return goal === 'perfect' ? isPerfect(day) : isDone(day, goal)
  }
  let date = achieved(today) ? today : addDays(today, -1)
  let count = 0
  while (achieved(date)) {
    count++
    date = addDays(date, -1)
  }
  return count
}

export interface Summary {
  dates: string[]
  days: Day[]
  work: { total: number; previousTotal: number; averagePerWorkedDay: number; daysWorked: number }
  sleep: { nights: number; average: number | null; bedtime: string | null; wakeTime: string | null }
  eat: { good: number; bad: number; skipped: number; goodPercent: number | null }
  activity: { days: number }
  meditation: { total: number; days: number }
  perfectDays: number
}

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)

/** Everything the dashboard shows for the last `length` days. */
export function summarize(all: DaysByDate, today: string, length: number): Summary {
  const dates = lastDays(today, length)
  const days = dates.map((date) => dayOn(all, date))
  const previous = lastDays(addDays(today, -length), length).map((date) => dayOn(all, date))
  // While today has no work yet, leave its counterpart out too, so mornings compare fairly.
  const comparable = dayOn(all, today).workMin > 0 ? previous : previous.slice(0, -1)

  const workTotal = sum(days.map((d) => d.workMin))
  const daysWorked = days.filter((d) => d.workMin > 0).length
  const nights = days.flatMap((d) => (d.sleep ? [d.sleep] : []))
  const meals = days.flatMap((d) => MEALS.map((meal) => d.meals[meal]))
  const good = meals.filter((m) => m === 'good').length
  const bad = meals.filter((m) => m === 'bad').length
  const skipped = meals.filter((m) => m === 'skipped').length
  const logged = good + bad + skipped

  return {
    dates,
    days,
    work: {
      total: workTotal,
      previousTotal: sum(comparable.map((d) => d.workMin)),
      averagePerWorkedDay: daysWorked ? Math.round(workTotal / daysWorked) : 0,
      daysWorked,
    },
    sleep: {
      nights: nights.length,
      average: nights.length
        ? Math.round(sum(nights.map((n) => sleepMinutes(n.start, n.end))) / nights.length)
        : null,
      bedtime: averageClock(nights.map((n) => n.start)),
      wakeTime: averageClock(nights.map((n) => n.end)),
    },
    eat: {
      good,
      bad,
      skipped,
      goodPercent: logged ? Math.round((good / logged) * 100) : null,
    },
    activity: { days: days.filter((d) => d.activity).length },
    meditation: {
      total: sum(days.map((d) => d.meditationMin)),
      days: days.filter((d) => d.meditationMin > 0).length,
    },
    perfectDays: days.filter(isPerfect).length,
  }
}

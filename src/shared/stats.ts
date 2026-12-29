import { addDays, countDays, daysSinceMonday, lastDays } from './dates'
import {
  doneCount,
  emptyDay,
  HABITS,
  isDone,
  FOODS,
  hasFood,
  ratingOf,
  type Day,
  type Habit,
  type LoggedDay,
} from './day'
import { hasEntries } from './journal'
import { averageClock, sleepMinutes } from './time'

export type DaysByDate = ReadonlyMap<string, Day>

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)

/** An older server sends days without the newer fields. */
export function indexDays<T extends LoggedDay>(days: T[]): Map<string, T> {
  return new Map(
    days.map((day) => [
      day.date,
      {
        ...day,
        snacks: day.snacks ?? emptyDay(day.date).snacks,
        gratitude: day.gratitude ?? [],
        wins: day.wins ?? [],
      },
    ]),
  )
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
function consecutive(today: string, achieved: (date: string) => boolean): number {
  let date = achieved(today) ? today : addDays(today, -1)
  let count = 0
  while (achieved(date)) {
    count++
    date = addDays(date, -1)
  }
  return count
}

export function streak(days: DaysByDate, goal: Habit | 'perfect', today: string): number {
  return consecutive(today, (date) => {
    const day = dayOn(days, date)
    return goal === 'perfect' ? isPerfect(day) : isDone(day, goal)
  })
}

/** Habits each of you needs for a day to count for the team flame. */
export const TEAM_GOAL = 3

/** Whether both of you did enough on that day. */
export function isTeamDay(mine: DaysByDate, theirs: DaysByDate, date: string): boolean {
  return [mine, theirs].every((days) => doneCount(dayOn(days, date)) >= TEAM_GOAL)
}

export function teamStreak(mine: DaysByDate, theirs: DaysByDate, today: string): number {
  return consecutive(today, (date) => isTeamDay(mine, theirs, date))
}

/** How many days there are from the first one with something recorded until today. */
export function daysRecorded(all: DaysByDate, today: string): number {
  const recorded = [...all.values()].filter(
    (day) => doneCount(day) > 0 || day.plan || hasEntries(day) || hasFood(day),
  )
  const first = recorded.reduce((min, day) => (day.date < min ? day.date : min), today)
  return countDays(first, today)
}

/** Every day of the last `count` weeks, from a Monday up to today. */
export function lastWeeks(all: DaysByDate, today: string, count: number): Day[] {
  const length = (count - 1) * 7 + daysSinceMonday(today) + 1
  return lastDays(today, length).map((date) => dayOn(all, date))
}

/** How many of these days came since a habit was first done, that one included. */
export function daysSinceFirst(days: Day[], habit: Habit): number {
  const first = days.findIndex((day) => isDone(day, habit))
  return first < 0 ? 0 : days.length - first
}

/** Habits done in the last seven days, today included. */
export function recentHabits(days: DaysByDate, today: string): number {
  return sum(lastDays(today, 7).map((date) => doneCount(dayOn(days, date))))
}

export interface PlanTally {
  done: number
  total: number
}

/** Written plans that can be judged: today's counts only once it is checked. */
export function tallyPlans(days: Day[], today: string): PlanTally {
  const judged = days.filter((d) => d.plan && (d.planDone || d.date < today))
  return { done: judged.filter((d) => d.planDone).length, total: judged.length }
}

export interface Summary {
  dates: string[]
  days: Day[]
  plans: PlanTally
  work: { days: number }
  sleep: { nights: number; average: number | null; bedtime: string | null; wakeTime: string | null }
  eat: { good: number; bad: number; skipped: number; goodPercent: number | null }
  activity: { days: number }
  meditation: { total: number; days: number }
  perfectDays: number
}

/** Everything the Summary shows for the last `length` days. */
export function summarize(all: DaysByDate, today: string, length: number): Summary {
  const dates = lastDays(today, length)
  const days = dates.map((date) => dayOn(all, date))
  const nights = days.flatMap((d) => (d.sleep ? [d.sleep] : []))
  const meals = days.flatMap((d) => FOODS.map((food) => ratingOf(d, food)))
  const good = meals.filter((m) => m === 'good').length
  const bad = meals.filter((m) => m === 'bad').length
  const skipped = meals.filter((m) => m === 'skipped').length
  const logged = good + bad + skipped

  return {
    dates,
    days,
    plans: tallyPlans(days, today),
    work: { days: days.filter((d) => isDone(d, 'work')).length },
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
    activity: { days: days.filter((d) => isDone(d, 'activity')).length },
    meditation: {
      total: sum(days.map((d) => d.meditationMin)),
      days: days.filter((d) => d.meditationMin > 0).length,
    },
    perfectDays: days.filter(isPerfect).length,
  }
}

import { addDays, daysSinceMonday, lastDays, toISODate } from './dates'
import {
  doneCount,
  FOODS,
  HABITS,
  hasFood,
  isDone,
  ratingOf,
  SNACKS,
  type Day,
  type Food,
  type Habit,
} from './day'
import { hasEntries, tallyJournal } from './journal'
import { dayOn, daysSinceFirst, isPerfect, isTeamDay, TEAM_GOAL, type DaysByDate } from './stats'
import { averageClock, clockToMinutes, MINUTES_PER_DAY, sleepMinutes } from './time'
import type { WorkSession } from './work'

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)

/** A night this long or longer counts as well rested. */
export const RESTED_MINUTES = 7 * 60

export interface HabitRate {
  habit: Habit
  done: number
  total: number
}

/**
 * How often each habit was done, strongest first. With `sinceFirst`, a habit is only measured
 * from the first day it was done.
 */
export function habitRates(days: Day[], sinceFirst: boolean): HabitRate[] {
  const share = ({ done, total }: HabitRate) => (total ? done / total : 0)
  return HABITS.map((habit) => ({
    habit,
    done: days.filter((day) => isDone(day, habit)).length,
    total: sinceFirst ? daysSinceFirst(days, habit) : days.length,
  })).sort((a, b) => share(b) - share(a))
}

/** Done out of everything that could have been done, from 0 to 100. */
export function score(rates: HabitRate[]): number {
  const total = sum(rates.map((rate) => rate.total))
  return total ? Math.round((sum(rates.map((rate) => rate.done)) / total) * 100) : 0
}

export interface Run {
  /** An unfinished today does not break it. */
  current: number
  longest: number
}

/** Streaks over days listed oldest first and ending today. */
export function runs(achieved: boolean[]): Run {
  let run = 0
  let longest = 0
  let beforeLast = 0
  for (const done of achieved) {
    beforeLast = run
    run = done ? run + 1 : 0
    longest = Math.max(longest, run)
  }
  return { current: achieved.at(-1) ? run : beforeLast, longest }
}

/** A day with at least as many habits as the team flame asks for. */
export function isGoodDay(day: Day): boolean {
  return doneCount(day) >= TEAM_GOAL
}

/** Average habits done on each weekday, Monday first. Null: no such day in the period. */
export function weekdayAverages(days: Day[]): (number | null)[] {
  return Array.from({ length: 7 }, (_, weekday) => {
    const counts = days.filter((day) => daysSinceMonday(day.date) === weekday).map(doneCount)
    return counts.length ? sum(counts) / counts.length : null
  })
}

/** Part of one day, in minutes from midnight. */
export interface Span {
  date: string
  from: number
  to: number
}

/** Splits each session into the local days it touched. */
export function workSpans(sessions: WorkSession[]): Span[] {
  return sessions.flatMap((session) => {
    const end = new Date(session.endedAt)
    const start = new Date(end.getTime() - session.seconds * 1000)
    const minute = (at: Date) => at.getHours() * 60 + at.getMinutes()
    const first = toISODate(start)
    const last = toISODate(end)
    const spans: Span[] = []
    for (let date = first; date <= last; date = addDays(date, 1)) {
      const from = date === first ? minute(start) : 0
      const to = date === last ? minute(end) : MINUTES_PER_DAY
      if (to > from) spans.push({ date, from, to })
    }
    return spans
  })
}

/** Sleep is logged on the wake-up day, so a night that crosses midnight starts the day before. */
export function sleepSpans(days: Day[]): Span[] {
  return days.flatMap(({ date, sleep }) => {
    if (!sleep) return []
    const from = clockToMinutes(sleep.start)
    const to = clockToMinutes(sleep.end)
    if (from < to) return [{ date, from, to }]
    return [
      { date: addDays(date, -1), from, to: MINUTES_PER_DAY },
      { date, from: 0, to },
    ].filter((span) => span.to > span.from)
  })
}

/** Minutes worked in each hour of each weekday: `[weekday][hour]`, Monday first. */
export function workByHour(sessions: WorkSession[], dates: string[]): number[][] {
  const wanted = new Set(dates)
  const grid = Array.from({ length: 7 }, () => Array<number>(24).fill(0))
  for (const { date, from, to } of workSpans(sessions)) {
    if (!wanted.has(date)) continue
    const row = grid[daysSinceMonday(date)]!
    for (let hour = Math.floor(from / 60); hour * 60 < to; hour++) {
      row[hour]! += Math.min(to, (hour + 1) * 60) - Math.max(from, hour * 60)
    }
  }
  return grid
}

/** The hour of the day with the most work, or null without any. */
export function peakHour(grid: number[][]): number | null {
  const hours = Array.from({ length: 24 }, (_, hour) => sum(grid.map((row) => row[hour]!)))
  const most = Math.max(...hours)
  return most > 0 ? hours.indexOf(most) : null
}

export interface SleepPattern {
  rested: number
  /** Average distance of bedtime from its own average, in minutes. */
  bedtimeSwing: number | null
}

export function sleepPattern(days: Day[]): SleepPattern {
  const nights = days.flatMap((day) => (day.sleep ? [day.sleep] : []))
  const usual = averageClock(nights.map((night) => night.start))
  const apart = (clock: string) => {
    const gap = Math.abs(clockToMinutes(clock) - clockToMinutes(usual!))
    return Math.min(gap, MINUTES_PER_DAY - gap)
  }
  return {
    rested: nights.filter((night) => sleepMinutes(night.start, night.end) >= RESTED_MINUTES).length,
    bedtimeSwing: usual
      ? Math.round(sum(nights.map((night) => apart(night.start))) / nights.length)
      : null,
  }
}

export interface MealCount {
  meal: Food
  good: number
  bad: number
  skipped: number
}

export function mealMix(days: Day[]): MealCount[] {
  const mix = FOODS.map((meal) => {
    const count = (rating: string) => days.filter((day) => ratingOf(day, meal) === rating).length
    return { meal, good: count('good'), bad: count('bad'), skipped: count('skipped') }
  })
  const optional: readonly Food[] = SNACKS
  return mix.filter(({ meal, good, bad }) => !optional.includes(meal) || good + bad > 0)
}

/** The activities written most often, ignoring capitals. */
export function topActivities(days: Day[], limit: number): { name: string; times: number }[] {
  const found = new Map<string, { name: string; times: number }>()
  for (const day of days) {
    const name = day.activity ? day.activityNote.trim() : ''
    if (!name) continue
    const entry = found.get(name.toLowerCase()) ?? { name, times: 0 }
    entry.times++
    found.set(name.toLowerCase(), entry)
  }
  return [...found.values()].sort((a, b) => b.times - a.times).slice(0, limit)
}

/** Every day from the first one with anything on it until today. */
export function history(all: DaysByDate, today: string): Day[] {
  const first = [...all.values()]
    .filter(
      (day) => doneCount(day) > 0 || day.plan || hasEntries(day) || hasFood(day),
    )
    .reduce((min, day) => (day.date < min ? day.date : min), today)
  const days: Day[] = []
  for (let date = first; date <= today; date = addDays(date, 1)) days.push(dayOn(all, date))
  return days
}

export interface Totals {
  workMin: number
  habits: number
  perfectDays: number
  meditationMin: number
  healthyMeals: number
  plansKept: number
  cheers: number
  gratitude: number
  wins: number
}

export function totals(days: Day[]): Totals {
  return {
    workMin: sum(days.map((day) => day.workMin)),
    habits: sum(days.map(doneCount)),
    perfectDays: days.filter(isPerfect).length,
    meditationMin: sum(days.map((day) => day.meditationMin)),
    healthyMeals: sum(days.map((day) => FOODS.filter((f) => ratingOf(day, f) === 'good').length)),
    plansKept: days.filter((day) => day.plan && day.planDone).length,
    cheers: days.filter((day) => day.cheered).length,
    gratitude: tallyJournal(days, 'gratitude').entries,
    wins: tallyJournal(days, 'wins').entries,
  }
}

export interface Milestone {
  /** How many steps are behind you. */
  earned: number
  /** Null once every step is earned. */
  next: number | null
  /** 0 to 1, from the last step earned to the next one. */
  progress: number
}

export function milestone(value: number, steps: readonly number[]): Milestone {
  const earned = steps.filter((step) => value >= step).length
  const next = steps[earned] ?? null
  const last = steps[earned - 1] ?? 0
  return { earned, next, progress: next === null ? 1 : (value - last) / (next - last) }
}

export interface Best {
  value: number
  date: string
}

export interface Records {
  workDay: Best | null
  /** Dated by its Monday. */
  workWeek: Best | null
  meditation: Best | null
  goodDays: number
  habits: Record<Habit, number>
  /** The most entries written in one day. */
  gratitudeDay: Best | null
  winsDay: Best | null
}

function best(entries: Iterable<[string, number]>): Best | null {
  let found: Best | null = null
  for (const [date, value] of entries) {
    if (value > (found?.value ?? 0)) found = { value, date }
  }
  return found
}

/** Personal bests over days listed oldest first. */
export function records(days: Day[]): Records {
  const weeks = new Map<string, number>()
  for (const day of days) {
    const monday = addDays(day.date, -daysSinceMonday(day.date))
    weeks.set(monday, (weeks.get(monday) ?? 0) + day.workMin)
  }
  const longest = (achieved: (day: Day) => boolean) => runs(days.map(achieved)).longest
  return {
    workDay: best(days.map((day) => [day.date, day.workMin])),
    workWeek: best(weeks),
    meditation: best(days.map((day) => [day.date, day.meditationMin])),
    goodDays: longest(isGoodDay),
    gratitudeDay: best(days.map((day) => [day.date, day.gratitude.length])),
    winsDay: best(days.map((day) => [day.date, day.wins.length])),
    habits: Object.fromEntries(
      HABITS.map((habit) => [habit, longest((day) => isDone(day, habit))]),
    ) as Record<Habit, number>,
  }
}

export interface Team {
  days: number
  longest: number
}

/** Days you both did enough, among the given dates. */
export function teamRecord(mine: DaysByDate, theirs: DaysByDate, today: string): Team {
  const first = [...mine.keys(), ...theirs.keys()].reduce((a, b) => (b < a ? b : a), today)
  const dates: string[] = []
  for (let date = first; date <= today; date = addDays(date, 1)) dates.push(date)
  const achieved = dates.map((date) => isTeamDay(mine, theirs, date))
  return { days: achieved.filter(Boolean).length, longest: runs(achieved).longest }
}

export interface Bucket {
  /** A day, or the first day of a month. */
  date: string
  value: number
}

/** One bar per day for short periods, one per month for long ones. */
export function buckets(
  days: Day[],
  value: (day: Day) => number,
  byMonth: boolean,
): Bucket[] {
  if (!byMonth) return days.map((day) => ({ date: day.date, value: value(day) }))
  const months = new Map<string, number>()
  for (const day of days) {
    const month = `${day.date.slice(0, 7)}-01`
    months.set(month, (months.get(month) ?? 0) + value(day))
  }
  return [...months].map(([date, total]) => ({ date, value: total }))
}

/** The `length` days right before the last `length` days. */
export function previousDays(all: DaysByDate, today: string, length: number): Day[] {
  return lastDays(addDays(today, -length), length).map((date) => dayOn(all, date))
}

/** How many finished days the long-run share of each habit looks back. */
export const LONG_RUN_DAYS = 30

export interface Consistency {
  /** Good days in a row. */
  goodDays: Run
  /** The last seven days, today included. */
  week: Day[]
  /** Finished days behind each share: fewer than 30 when you just started. */
  finished: number
  /** Share of those days each habit was done, from 0 to 100. Null before the first day is over. */
  shares: Record<Habit, number | null>
}

/** Everything the Summary shows. Today only counts for what is already done, never against you. */
export function consistency(all: DaysByDate, today: string): Consistency {
  const days = history(all, today)
  const finished = days.slice(0, -1).slice(-LONG_RUN_DAYS)
  const share = (habit: Habit) =>
    finished.length
      ? Math.round((finished.filter((day) => isDone(day, habit)).length / finished.length) * 100)
      : null
  return {
    goodDays: runs(days.map(isGoodDay)),
    week: lastDays(today, 7).map((date) => dayOn(all, date)),
    finished: finished.length,
    shares: Object.fromEntries(HABITS.map((habit) => [habit, share(habit)])) as Consistency['shares'],
  }
}

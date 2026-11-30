import { z } from 'zod'
import { MINUTES_PER_DAY } from './time'

export const HABITS = ['work', 'sleep', 'eat', 'activity', 'meditation'] as const
export type Habit = (typeof HABITS)[number]

export const MEALS = ['breakfast', 'lunch', 'dinner'] as const
export type Meal = (typeof MEALS)[number]

export const MEAL_RATINGS = ['good', 'bad', 'skipped'] as const
export type MealRating = (typeof MEAL_RATINGS)[number]
export type Meals = Record<Meal, MealRating | null>

export const PROOF_KINDS = ['sleep', 'activity'] as const
export type ProofKind = (typeof PROOF_KINDS)[number]

export const NOTE_MAX_LENGTH = 60
/** One clear goal or a few small ones: about four lines on a phone. */
export const PLAN_MAX_LENGTH = 120
export const PROOF_MAX_BYTES = 1_500_000
export const PROOF_TYPES = ['image/webp', 'image/jpeg', 'image/png'] as const

const minutes = z.number().int().min(0).max(MINUTES_PER_DAY)
const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)
const rating = z.enum(MEAL_RATINGS).nullable()
const sleep = z
  .strictObject({ start: clock, end: clock })
  .refine((value) => value.start !== value.end, 'Sleep cannot start and end at the same time')

/** What can be changed on a day. Every field is optional: send only what changed. */
export const dayPatchSchema = z
  .strictObject({
    sleep: sleep.nullable(),
    meals: z.strictObject({ breakfast: rating, lunch: rating, dinner: rating }),
    activity: z.boolean(),
    activityNote: z.string().max(NOTE_MAX_LENGTH),
    meditationMin: minutes,
    // What you intend to do that day, and whether you did it. Not one of the habits.
    plan: z.string().max(PLAN_MAX_LENGTH),
    planDone: z.boolean(),
  })
  .partial()

export type DayPatch = z.infer<typeof dayPatchSchema>

/** A day as AccPal saves it: what you enter, plus your partner's cheer. */
export interface LoggedDay extends Required<DayPatch> {
  date: string
  proofs: ProofKind[]
  /** Only your partner can set this. */
  cheered: boolean
}

export interface Day extends LoggedDay {
  /** Comes from ExecutionOS. */
  workMin: number
}

export function emptyDay(date: string): Day {
  return {
    date,
    workMin: 0,
    sleep: null,
    meals: { breakfast: null, lunch: null, dinner: null },
    activity: false,
    activityNote: '',
    meditationMin: 0,
    plan: '',
    planDone: false,
    proofs: [],
    cheered: false,
  }
}

/** Whether a habit counts as achieved on that day (drives progress and streaks). */
export function isDone(day: Day, habit: Habit): boolean {
  switch (habit) {
    case 'work':
      return day.workMin > 0
    case 'sleep':
      return day.sleep !== null
    case 'eat':
      // All three meals logged and none skipped.
      return MEALS.every((meal) => day.meals[meal] === 'good' || day.meals[meal] === 'bad')
    case 'activity':
      return day.activity
    case 'meditation':
      return day.meditationMin > 0
  }
}

export function doneCount(day: Day): number {
  return HABITS.filter((habit) => isDone(day, habit)).length
}

export interface PublicUser {
  id: string
  name: string
  defaultColor: 'blue' | 'pink'
}

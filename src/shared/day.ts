import { z } from 'zod'
import { MINUTES_PER_DAY } from './time'

export const HABITS = ['work', 'sleep', 'eat', 'activity', 'meditation'] as const
export type Habit = (typeof HABITS)[number]

export const MEALS = ['breakfast', 'lunch', 'dinner'] as const
export type Meal = (typeof MEALS)[number]

export const MEAL_RATINGS = ['good', 'bad', 'skipped'] as const
export type MealRating = (typeof MEAL_RATINGS)[number]
export type Meals = Record<Meal, MealRating | null>

/** Optional: they never count towards the eating habit. */
export const SNACKS = ['morningSnack', 'snack'] as const
export type Snack = (typeof SNACKS)[number]
export const SNACK_RATINGS = ['good', 'bad'] as const
export type Snacks = Record<Snack, (typeof SNACK_RATINGS)[number] | null>

/** Meals and snacks in the order of the day. */
export const FOODS = ['breakfast', 'morningSnack', 'lunch', 'snack', 'dinner'] as const
export type Food = (typeof FOODS)[number]

/** The two lists you can write each day. */
export const JOURNALS = ['gratitude', 'wins'] as const
export type Journal = (typeof JOURNALS)[number]
export const JOURNAL_ITEM_MAX_LENGTH = 200
export const JOURNAL_MAX_ITEMS = 30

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
const snackRating = z.enum(SNACK_RATINGS).nullable()
const entries = z.array(z.string().max(JOURNAL_ITEM_MAX_LENGTH)).max(JOURNAL_MAX_ITEMS)
const sleep = z
  .strictObject({ start: clock, end: clock })
  .refine((value) => value.start !== value.end, 'Sleep cannot start and end at the same time')

/** What can be changed on a day. Every field is optional: send only what changed. */
export const dayPatchSchema = z
  .strictObject({
    sleep: sleep.nullable(),
    meals: z.strictObject({ breakfast: rating, lunch: rating, dinner: rating }),
    snacks: z.strictObject({ morningSnack: snackRating, snack: snackRating }),
    activity: z.boolean(),
    activityNote: z.string().max(NOTE_MAX_LENGTH),
    meditationMin: minutes,
    /** Not one of the habits. */
    plan: z.string().max(PLAN_MAX_LENGTH),
    planDone: z.boolean(),
    /** Not habits either: lists you write on the day itself. */
    gratitude: entries,
    wins: entries,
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
    snacks: { morningSnack: null, snack: null },
    activity: false,
    activityNote: '',
    meditationMin: 0,
    plan: '',
    planDone: false,
    gratitude: [],
    wins: [],
    proofs: [],
    cheered: false,
  }
}

/** How a meal or a snack was rated. */
export function ratingOf(day: Day, food: Food): MealRating | null {
  return food === 'morningSnack' || food === 'snack' ? day.snacks[food] : day.meals[food]
}

/** Whether anything was eaten or skipped, as far as the log says. */
export function hasFood(day: Day): boolean {
  return FOODS.some((food) => ratingOf(day, food))
}

/** Whether a habit counts as achieved on that day (drives progress and streaks). */
export function isDone(day: Day, habit: Habit): boolean {
  switch (habit) {
    case 'work':
      return day.workMin > 0
    case 'sleep':
      return day.sleep !== null
    case 'eat':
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

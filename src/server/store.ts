import type { D1Database } from '@cloudflare/workers-types'
import { z } from 'zod'
import type { DayPatch, LoggedDay, MealRating, SnackRating } from '../shared/day'
import { cleanEntries } from '../shared/journal'
import { readJson } from '../shared/json'

interface DayRow {
  date: string
  sleep_start: string | null
  sleep_end: string | null
  breakfast: MealRating | null
  lunch: MealRating | null
  dinner: MealRating | null
  morning_snack: SnackRating | null
  snack: SnackRating | null
  activity: number
  activity_note: string
  meditation_min: number
  plan: string
  plan_done: number
  cheered: number
  gratitude: string
  wins: string
}

/** A damaged list reads as empty rather than hiding the whole day. */
const readEntries = (json: string) => readJson(json, z.array(z.string())) ?? []

/** Installed apps from before pictures were removed still expect an empty `proofs`. */
function toDay(row: DayRow): LoggedDay & { proofs: [] } {
  return {
    date: row.date,
    sleep: row.sleep_start && row.sleep_end ? { start: row.sleep_start, end: row.sleep_end } : null,
    meals: { breakfast: row.breakfast, lunch: row.lunch, dinner: row.dinner },
    snacks: { morningSnack: row.morning_snack, snack: row.snack },
    activity: row.activity === 1,
    activityNote: row.activity_note,
    meditationMin: row.meditation_min,
    plan: row.plan,
    planDone: row.plan_done === 1 && row.plan !== '',
    gratitude: readEntries(row.gratitude),
    wins: readEntries(row.wins),
    proofs: [],
    cheered: row.cheered === 1,
  }
}

export async function listDays(db: D1Database, userId: string, from: string, to: string) {
  const { results } = await db
    .prepare('SELECT * FROM days WHERE user_id = ? AND date BETWEEN ? AND ? ORDER BY date')
    .bind(userId, from, to)
    .all<DayRow>()
  return results.map(toDay)
}

/**
 * The columns a patch changes, never named by what someone sent. Erasing the plan also erases its
 * check. The journal lists are saved cleaned.
 */
function toColumns(patch: DayPatch): Record<string, string | number | null> {
  const columns: Record<string, string | number | null> = {}
  if (patch.sleep !== undefined) {
    columns.sleep_start = patch.sleep?.start ?? null
    columns.sleep_end = patch.sleep?.end ?? null
  }
  if (patch.meals !== undefined) Object.assign(columns, patch.meals)
  if (patch.snacks !== undefined) {
    columns.morning_snack = patch.snacks.morningSnack
    columns.snack = patch.snacks.snack
  }
  if (patch.activity !== undefined) columns.activity = patch.activity ? 1 : 0
  if (patch.activityNote !== undefined) columns.activity_note = patch.activityNote.trim()
  if (patch.meditationMin !== undefined) columns.meditation_min = patch.meditationMin
  if (patch.planDone !== undefined) columns.plan_done = patch.planDone ? 1 : 0
  if (patch.plan !== undefined) {
    columns.plan = patch.plan.trim()
    if (!columns.plan) columns.plan_done = 0
  }
  if (patch.gratitude !== undefined)
    columns.gratitude = JSON.stringify(cleanEntries(patch.gratitude))
  if (patch.wins !== undefined) columns.wins = JSON.stringify(cleanEntries(patch.wins))
  return columns
}

/** Writes only what the patch changes. */
export async function saveDay(db: D1Database, userId: string, date: string, patch: DayPatch) {
  const columns = toColumns(patch)
  const names = Object.keys(columns)
  if (names.length === 0) return

  await db
    .prepare(
      `INSERT INTO days (user_id, date, ${names.join(', ')})
       VALUES (?, ?, ${names.map(() => '?').join(', ')})
       ON CONFLICT (user_id, date) DO UPDATE SET
       ${names.map((name) => `${name} = excluded.${name}`).join(', ')}`,
    )
    .bind(userId, date, ...Object.values(columns))
    .run()
}

/** A cheer is for good: nothing takes it back. */
export async function saveCheer(db: D1Database, userId: string, date: string) {
  await db
    .prepare(
      `INSERT INTO days (user_id, date, cheered) VALUES (?, ?, 1)
       ON CONFLICT (user_id, date) DO UPDATE SET cheered = 1`,
    )
    .bind(userId, date)
    .run()
}

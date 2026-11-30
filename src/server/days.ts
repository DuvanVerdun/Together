import type { D1Database } from '@cloudflare/workers-types'
import { Hono } from 'hono'
import { addDays, isISODate } from '../shared/dates'
import { dayPatchSchema, emptyDay, type Day, type DayPatch, type MealRating, type ProofKind } from '../shared/day'
import { requireUser } from './auth'
import type { AppContext } from './env'
import { getAccounts } from './users'

interface DayRow {
  date: string
  work_min: number
  sleep_start: string | null
  sleep_end: string | null
  breakfast: MealRating | null
  lunch: MealRating | null
  dinner: MealRating | null
  activity: number
  activity_note: string
  meditation_min: number
  plan: string
  plan_done: number
}

function toDay(row: DayRow, proofs: ProofKind[]): Day {
  return {
    date: row.date,
    workMin: row.work_min,
    sleep: row.sleep_start && row.sleep_end ? { start: row.sleep_start, end: row.sleep_end } : null,
    meals: { breakfast: row.breakfast, lunch: row.lunch, dinner: row.dinner },
    activity: row.activity === 1,
    activityNote: row.activity_note,
    meditationMin: row.meditation_min,
    plan: row.plan,
    planDone: row.plan_done === 1 && row.plan !== '',
    proofs,
  }
}

async function listDays(db: D1Database, userId: string, from: string, to: string): Promise<Day[]> {
  const range = 'user_id = ? AND date BETWEEN ? AND ?'
  const [days, proofs] = await Promise.all([
    db.prepare(`SELECT * FROM days WHERE ${range} ORDER BY date`).bind(userId, from, to).all<DayRow>(),
    db
      .prepare(`SELECT date, kind FROM proofs WHERE ${range}`)
      .bind(userId, from, to)
      .all<{ date: string; kind: ProofKind }>(),
  ])
  return days.results.map((row) =>
    toDay(
      row,
      proofs.results.filter((p) => p.date === row.date).map((p) => p.kind),
    ),
  )
}

// Writes only the columns present in the patch. Column names never come from user input.
async function saveDay(db: D1Database, userId: string, date: string, patch: DayPatch) {
  const columns: Record<string, string | number | null> = {}
  if (patch.workMin !== undefined) columns.work_min = patch.workMin
  if (patch.sleep !== undefined) {
    columns.sleep_start = patch.sleep?.start ?? null
    columns.sleep_end = patch.sleep?.end ?? null
  }
  if (patch.meals !== undefined) Object.assign(columns, patch.meals)
  if (patch.activity !== undefined) columns.activity = patch.activity ? 1 : 0
  if (patch.activityNote !== undefined) columns.activity_note = patch.activityNote.trim()
  if (patch.meditationMin !== undefined) columns.meditation_min = patch.meditationMin
  if (patch.planDone !== undefined) columns.plan_done = patch.planDone ? 1 : 0
  if (patch.plan !== undefined) {
    columns.plan = patch.plan.trim()
    // Erasing the plan also erases its check, so a new plan starts unchecked.
    if (!columns.plan) columns.plan_done = 0
  }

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

/** A real date that is not in the future (allowing for timezones ahead of the server). */
export function isLoggableDate(date: string): boolean {
  return isISODate(date) && date <= addDays(new Date().toISOString().slice(0, 10), 1)
}

export const days = new Hono<AppContext>()
  .use(requireUser)
  // Reading: either person's days. That is the point of an accountability pal.
  .get('/', async (c) => {
    const { user = c.var.userId, from = '', to = '' } = c.req.query()
    if (!getAccounts(c.env).some((a) => a.id === user)) return c.json({ error: 'Unknown user' }, 404)
    if (!isISODate(from) || !isISODate(to)) return c.json({ error: 'Invalid dates' }, 400)
    return c.json({ days: await listDays(c.env.DB, user, from, to) })
  })
  // Writing: always your own day. There is no way to name another user here.
  .patch('/:date', async (c) => {
    const date = c.req.param('date')
    const patch = dayPatchSchema.safeParse(await c.req.json().catch(() => null))
    if (!isLoggableDate(date) || !patch.success) return c.json({ error: 'Invalid request' }, 400)

    await saveDay(c.env.DB, c.var.userId, date, patch.data)
    const [day] = await listDays(c.env.DB, c.var.userId, date, date)
    return c.json({ day: day ?? emptyDay(date) })
  })

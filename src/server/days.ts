import type { D1Database } from '@cloudflare/workers-types'
import { Hono } from 'hono'
import { addDays, isISODate } from '../shared/dates'
import { cleanEntries, isWritableDate } from '../shared/journal'
import {
  dayPatchSchema,
  emptyDay,
  type DayPatch,
  type LoggedDay,
  type MealRating,
  type ProofKind,
} from '../shared/day'
import { requireUser } from './auth'
import type { AppContext } from './env'
import { getAccounts } from './users'

interface DayRow {
  date: string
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
  cheered: number
  gratitude: string
  wins: string
}

/** Never throws: a damaged list reads as empty rather than hiding the whole day. */
function readEntries(json: string | null | undefined): string[] {
  try {
    const list: unknown = JSON.parse(json ?? '[]')
    return Array.isArray(list) ? list.filter((item): item is string => typeof item === 'string') : []
  } catch {
    return []
  }
}

function toDay(row: DayRow, proofs: ProofKind[]): LoggedDay {
  return {
    date: row.date,
    sleep: row.sleep_start && row.sleep_end ? { start: row.sleep_start, end: row.sleep_end } : null,
    meals: { breakfast: row.breakfast, lunch: row.lunch, dinner: row.dinner },
    activity: row.activity === 1,
    activityNote: row.activity_note,
    meditationMin: row.meditation_min,
    plan: row.plan,
    planDone: row.plan_done === 1 && row.plan !== '',
    gratitude: readEntries(row.gratitude),
    wins: readEntries(row.wins),
    proofs,
    cheered: row.cheered === 1,
  }
}

async function listDays(db: D1Database, userId: string, from: string, to: string) {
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

/**
 * Writes only the columns in the patch, never names taken from user input.
 * Erasing the plan also erases its check. The journal lists are saved cleaned.
 */
async function saveDay(db: D1Database, userId: string, date: string, patch: DayPatch) {
  const columns: Record<string, string | number | null> = {}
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
    if (!columns.plan) columns.plan_done = 0
  }
  if (patch.gratitude !== undefined) columns.gratitude = JSON.stringify(cleanEntries(patch.gratitude))
  if (patch.wins !== undefined) columns.wins = JSON.stringify(cleanEntries(patch.wins))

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

async function saveCheer(db: D1Database, userId: string, date: string, cheered: boolean) {
  await db
    .prepare(
      `INSERT INTO days (user_id, date, cheered) VALUES (?, ?, ?)
       ON CONFLICT (user_id, date) DO UPDATE SET cheered = excluded.cheered`,
    )
    .bind(userId, date, cheered ? 1 : 0)
    .run()
}

/** A real date, not in the future. Allows for timezones ahead of the server. */
export function isLoggableDate(date: string): boolean {
  return isISODate(date) && date <= addDays(new Date().toISOString().slice(0, 10), 1)
}

/** The plan and the journal can only be written on the day itself. */
const DAY_ONLY_FIELDS = ['plan', 'planDone', 'gratitude', 'wins'] as const

/**
 * The server has no time zone for you, so it allows the days that could be today somewhere:
 * yesterday to tomorrow in UTC. The app itself is stricter and only offers today.
 */
function touchesPastDay(date: string, patch: DayPatch): boolean {
  const utcToday = new Date().toISOString().slice(0, 10)
  return DAY_ONLY_FIELDS.some((field) => patch[field] !== undefined) && !isWritableDate(date, utcToday)
}

export const days = new Hono<AppContext>()
  .use(requireUser)
  .get('/', async (c) => {
    const { user = c.var.userId, from = '', to = '' } = c.req.query()
    if (!getAccounts(c.env).some((a) => a.id === user)) return c.json({ error: 'Unknown user' }, 404)
    if (!isISODate(from) || !isISODate(to)) return c.json({ error: 'Invalid dates' }, 400)
    return c.json({ days: await listDays(c.env.DB, user, from, to) })
  })
  .on(['PUT', 'DELETE'], '/:date/cheer', async (c) => {
    const date = c.req.param('date')
    if (!isLoggableDate(date)) return c.json({ error: 'Invalid request' }, 400)

    const partner = getAccounts(c.env).find((a) => a.id !== c.var.userId)!
    await saveCheer(c.env.DB, partner.id, date, c.req.method === 'PUT')
    return c.body(null, 204)
  })
  .patch('/:date', async (c) => {
    const date = c.req.param('date')
    const patch = dayPatchSchema.safeParse(await c.req.json().catch(() => null))
    if (!isLoggableDate(date) || !patch.success) return c.json({ error: 'Invalid request' }, 400)
    if (touchesPastDay(date, patch.data)) return c.json({ error: 'Past days are read only' }, 403)

    await saveDay(c.env.DB, c.var.userId, date, patch.data)
    const [day] = await listDays(c.env.DB, c.var.userId, date, date)
    return c.json({ day: day ?? emptyDay(date) })
  })

import type { D1Database } from '@cloudflare/workers-types'
import { Hono } from 'hono'
import { parseSkills } from '../shared/behavior'
import { requireUser } from './auth'
import type { AppContext } from './env'
import { getAccounts } from './users'

/** D1 rows hold up to 2 MB; stay well under it. */
export const MAX_CHARS = 1_500_000

// Newer data wins: an older save (a stale tab) never overwrites a newer one.
const UPSERT = `INSERT INTO behavior (user_id, data, saved_at) VALUES (?, ?, ?)
  ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, saved_at = excluded.saved_at
  WHERE excluded.saved_at >= behavior.saved_at`

async function current(db: D1Database, userId: string) {
  const row = await db
    .prepare('SELECT data, saved_at FROM behavior WHERE user_id = ?')
    .bind(userId)
    .first<{ data: string; saved_at: number }>()
  return row
    ? { data: JSON.parse(row.data) as unknown, savedAt: row.saved_at }
    : { data: null, savedAt: 0 }
}

function readBody(text: string): { data: unknown[]; savedAt: number } | null {
  try {
    const { data, savedAt } = JSON.parse(text) as { data?: unknown; savedAt?: unknown }
    if (!Array.isArray(data) || typeof savedAt !== 'number') return null
    if (!Number.isFinite(savedAt) || savedAt < 0) return null
    return { data, savedAt }
  } catch {
    return null
  }
}

export const behavior = new Hono<AppContext>()
  .use(requireUser)
  // Reading: either person's tree. That is the point of an accountability pal.
  .get('/', async (c) => {
    const { user = c.var.userId } = c.req.query()
    if (!getAccounts(c.env).some((a) => a.id === user)) return c.json({ error: 'Unknown user' }, 404)
    return c.json(await current(c.env.DB, user))
  })
  // Writing: always your own tree. There is no way to name another user here.
  .put('/', async (c) => {
    const text = await c.req.text()
    if (text.length > MAX_CHARS) return c.json({ error: 'Too large' }, 413)
    const body = readBody(text)
    if (!body) return c.json({ error: 'Invalid request' }, 400)

    const skills = parseSkills(body.data)
    const userId = c.var.userId
    const result = await c.env.DB.prepare(UPSERT)
      .bind(userId, JSON.stringify(skills), body.savedAt)
      .run()
    if (result.meta.changes > 0) return c.body(null, 204)
    return c.json(await current(c.env.DB, userId), 409)
  })

import { Hono } from 'hono'
import { z } from 'zod'
import { readSessionsCopy, type WorkLink, type WorkLinks } from '../shared/work'
import { requireUser } from './auth'
import { readBody } from './body'
import type { AppContext, Env } from './env'
import { readSessions } from './executionos'
import { checkWork, later } from './notify'
import { getAccounts } from './users'
import { seal, unseal } from './vault'

/** How soon ExecutionOS may be asked again about the same person. */
export const SYNC_EVERY_MS = 30_000

/** Keys are printable characters without spaces. */
const linkSchema = z.object({
  key: z
    .string()
    .max(200)
    .regex(/^[!-~]+$/),
})

interface LinkRow {
  user_id: string
  username: string
  status: WorkLink['status']
  sessions: string
}

/** Both people's links. Keys are never part of it. */
async function listLinks(env: Env): Promise<WorkLinks> {
  const { results } = await env.DB.prepare(
    'SELECT user_id, username, status, sessions FROM executionos_links',
  ).all<LinkRow>()

  return Object.fromEntries(
    getAccounts(env).map(({ id }) => {
      const row = results.find((link) => link.user_id === id)
      const link = row && {
        username: row.username,
        status: row.status,
        sessions: readSessionsCopy(row.sessions),
      }
      return [id, link ?? null]
    }),
  )
}

/**
 * Replaces one person's copy, unless it was just checked. Claiming the turn first stops two
 * open apps from asking at once. A failed check keeps the last copy, and nothing is saved if
 * the key changed meanwhile.
 */
export async function sync(env: Env, userId: string, now: number) {
  const claimed = await env.DB.prepare(
    `UPDATE executionos_links SET checked_at = ?1
     WHERE user_id = ?2 AND checked_at <= ?3 RETURNING key, sessions`,
  )
    .bind(now, userId, now - SYNC_EVERY_MS)
    .first<{ key: string; sessions: string }>()
  if (!claimed) return

  const key = await unseal(env.SESSION_SECRET!, claimed.key)
  const reply = key
    ? await readSessions(key, readSessionsCopy(claimed.sessions))
    : ({ status: 'rejected' } as const)

  const update =
    reply.status === 'ok'
      ? env.DB.prepare(
          `UPDATE executionos_links SET status = 'ok', username = ?, sessions = ?
           WHERE user_id = ? AND key = ?`,
        ).bind(reply.username, JSON.stringify(reply.sessions), userId, claimed.key)
      : env.DB.prepare(
          'UPDATE executionos_links SET status = ? WHERE user_id = ? AND key = ?',
        ).bind(reply.status, userId, claimed.key)
  await update.run()
}

export const work = new Hono<AppContext>()
  .use(requireUser)
  .get('/', async (c) => c.json({ links: await listLinks(c.env) }))
  .post('/sync', async (c) => {
    const now = Date.now()
    await Promise.all(getAccounts(c.env).map(({ id }) => sync(c.env, id, now)))
    await later(c, checkWork(c.env, now))
    return c.json({ links: await listLinks(c.env) })
  })
  .put('/link', async (c) => {
    /** 422, because the app reads 401 as signed out. */
    const rejected = () => c.json({ error: 'Key rejected' }, 422)
    const body = await readBody(c, linkSchema)
    if (!body) return rejected()

    const reply = await readSessions(body.key)
    if (reply.status === 'rejected') return rejected()
    if (reply.status !== 'ok') return c.json({ error: 'No answer from ExecutionOS' }, 502)

    await c.env.DB.prepare(
      `INSERT OR REPLACE INTO executionos_links
       (user_id, key, username, sessions, status, checked_at) VALUES (?, ?, ?, ?, 'ok', ?)`,
    )
      .bind(
        c.var.userId,
        await seal(c.env.SESSION_SECRET!, body.key),
        reply.username,
        JSON.stringify(reply.sessions),
        Date.now(),
      )
      .run()
    return c.json({ links: await listLinks(c.env) })
  })
  .delete('/link', async (c) => {
    await c.env.DB.prepare('DELETE FROM executionos_links WHERE user_id = ?')
      .bind(c.var.userId)
      .run()
    return c.json({ links: await listLinks(c.env) })
  })

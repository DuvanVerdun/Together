// Work time comes from ExecutionOS. AccPal keeps each person's key and a copy of their sessions.
import { Hono } from 'hono'
import { z } from 'zod'
import type { WorkLink, WorkLinks } from '../shared/work'
import { requireUser } from './auth'
import type { AppContext, Env } from './env'
import { readSessions } from './executionos'
import { getAccounts } from './users'
import { seal, unseal } from './vault'

/** How soon ExecutionOS may be asked again about the same person. */
export const SYNC_EVERY_MS = 30_000

// Printable characters without spaces: anything else cannot be a key.
const linkSchema = z.object({ key: z.string().max(200).regex(/^[!-~]+$/) })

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
        sessions: JSON.parse(row.sessions),
      }
      return [id, link ?? null]
    }),
  )
}

/** Replaces one person's copy with what ExecutionOS says now, unless it was just checked. */
async function sync(env: Env, userId: string) {
  const now = Date.now()
  // Claiming the turn first stops two open apps from asking at the same time.
  const claimed = await env.DB.prepare(
    `UPDATE executionos_links SET checked_at = ?1
     WHERE user_id = ?2 AND checked_at <= ?3 RETURNING key`,
  )
    .bind(now, userId, now - SYNC_EVERY_MS)
    .first<{ key: string }>()
  if (!claimed) return

  const key = await unseal(env.SESSION_SECRET!, claimed.key)
  const reply = key ? await readSessions(env, key) : ({ status: 'rejected' } as const)

  // Matching the key skips the save if the person linked again or unlinked meanwhile.
  const update =
    reply.status === 'ok'
      ? env.DB.prepare(
          `UPDATE executionos_links SET status = 'ok', username = ?, sessions = ?
           WHERE user_id = ? AND key = ?`,
        ).bind(reply.username, JSON.stringify(reply.sessions), userId, claimed.key)
      : // A failed check keeps the last copy.
        env.DB.prepare(
          'UPDATE executionos_links SET status = ? WHERE user_id = ? AND key = ?',
        ).bind(reply.status, userId, claimed.key)
  await update.run()
}

export const work = new Hono<AppContext>()
  .use(requireUser)
  // The saved copy, for both people.
  .get('/', async (c) => c.json({ links: await listLinks(c.env) }))
  // Opening the app refreshes both people.
  .post('/sync', async (c) => {
    await Promise.all(getAccounts(c.env).map(({ id }) => sync(c.env, id)))
    return c.json({ links: await listLinks(c.env) })
  })
  // Linking and unlinking: always yourself. A key is saved only if ExecutionOS accepts it.
  .put('/link', async (c) => {
    // 422 and not 401, which the app takes to mean "signed out".
    const rejected = () => c.json({ error: 'Key rejected' }, 422)
    const body = linkSchema.safeParse(await c.req.json().catch(() => null))
    if (!body.success) return rejected()

    const reply = await readSessions(c.env, body.data.key)
    if (reply.status === 'rejected') return rejected()
    if (reply.status !== 'ok') return c.json({ error: 'No answer from ExecutionOS' }, 502)

    await c.env.DB.prepare(
      `INSERT OR REPLACE INTO executionos_links
       (user_id, key, username, sessions, status, checked_at) VALUES (?, ?, ?, ?, 'ok', ?)`,
    )
      .bind(
        c.var.userId,
        await seal(c.env.SESSION_SECRET!, body.data.key),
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

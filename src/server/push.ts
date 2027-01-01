import { Hono } from 'hono'
import { z } from 'zod'
import { requireUser } from './auth'
import { readBody } from './body'
import type { AppContext } from './env'

const token = z.string().regex(/^Expo(nent)?PushToken\[[^\]]{1,200}\]$/)

const isTimeZone = (value: string) => {
  try {
    new Intl.DateTimeFormat('en', { timeZone: value })
    return true
  } catch {
    return false
  }
}

const registration = z.strictObject({
  token,
  language: z.enum(['en', 'es']),
  timeZone: z.string().max(60).refine(isTimeZone),
})

/** Which phones to notify. A phone belongs to whoever signed in on it last. */
export const push = new Hono<AppContext>()
  .use(requireUser)
  .put('/', async (c) => {
    const body = await readBody(c, registration)
    if (!body) return c.json({ error: 'Invalid request' }, 400)

    await c.env.DB.prepare(
      'INSERT OR REPLACE INTO push_tokens (token, user_id, language, time_zone) VALUES (?, ?, ?, ?)',
    )
      .bind(body.token, c.var.userId, body.language, body.timeZone)
      .run()
    return c.body(null, 204)
  })
  .delete('/', async (c) => {
    const body = await readBody(c, z.strictObject({ token }))
    if (!body) return c.json({ error: 'Invalid request' }, 400)

    await c.env.DB.prepare('DELETE FROM push_tokens WHERE token = ? AND user_id = ?')
      .bind(body.token, c.var.userId)
      .run()
    return c.body(null, 204)
  })

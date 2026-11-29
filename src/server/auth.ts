import { Hono, type Context } from 'hono'
import { deleteCookie, getSignedCookie, setSignedCookie } from 'hono/cookie'
import { createMiddleware } from 'hono/factory'
import { z } from 'zod'
import type { AppContext } from './env'
import { getAccounts, toPublic } from './users'

const COOKIE = 'accpal_session'
const SESSION_SECONDS = 60 * 60 * 24 * 365
export const MAX_FAILURES = 10
const FAILURE_WINDOW_MS = 15 * 60 * 1000

const loginSchema = z.object({ userId: z.string(), password: z.string().min(1).max(200) })

async function startSession(c: Context<AppContext>, userId: string) {
  const expires = Date.now() + SESSION_SECONDS * 1000
  await setSignedCookie(c, COOKIE, `${userId}.${expires}`, c.env.SESSION_SECRET!, {
    httpOnly: true,
    sameSite: 'Lax',
    secure: new URL(c.req.url).protocol === 'https:',
    path: '/',
    maxAge: SESSION_SECONDS,
  })
}

// Compares hashes so the time taken says nothing about how close a guess was.
async function samePassword(given: string, expected: string): Promise<boolean> {
  const hash = async (text: string) =>
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))
  const [a, b] = await Promise.all([hash(given), hash(expected)])
  return a.reduce((diff, byte, i) => diff | (byte ^ b[i]!), 0) === 0
}

/** Lets the request through only with a valid session cookie. */
export const requireUser = createMiddleware<AppContext>(async (c, next) => {
  const value = await getSignedCookie(c, c.env.SESSION_SECRET!, COOKIE)
  const [userId, expires] = value ? value.split('.') : []
  const known = getAccounts(c.env).some((account) => account.id === userId)
  if (!userId || !known || !(Number(expires) > Date.now())) {
    return c.json({ error: 'Not signed in' }, 401)
  }
  c.set('userId', userId)
  await next()
})

export const auth = new Hono<AppContext>()
  // Public on purpose: the login screen shows one button per person.
  .get('/users', (c) => c.json({ users: getAccounts(c.env).map(toPublic) }))
  .post('/login', async (c) => {
    const body = loginSchema.safeParse(await c.req.json().catch(() => null))
    if (!body.success) return c.json({ error: 'Invalid request' }, 400)

    const account = getAccounts(c.env).find((a) => a.id === body.data.userId)
    if (!account) return c.json({ error: 'Wrong password' }, 401)

    const recent = await c.env.DB.prepare(
      'SELECT COUNT(*) AS total FROM login_failures WHERE user_id = ? AND at > ?',
    )
      .bind(account.id, Date.now() - FAILURE_WINDOW_MS)
      .first<{ total: number }>()
    if ((recent?.total ?? 0) >= MAX_FAILURES) {
      return c.json({ error: 'Too many attempts' }, 429)
    }

    if (!(await samePassword(body.data.password, account.password))) {
      await c.env.DB.prepare('INSERT INTO login_failures (user_id, at) VALUES (?, ?)')
        .bind(account.id, Date.now())
        .run()
      return c.json({ error: 'Wrong password' }, 401)
    }

    await c.env.DB.prepare('DELETE FROM login_failures WHERE user_id = ?').bind(account.id).run()
    await startSession(c, account.id)
    return c.body(null, 204)
  })
  .post('/logout', (c) => {
    deleteCookie(c, COOKIE, { path: '/' })
    return c.body(null, 204)
  })
  .get('/session', requireUser, async (c) => {
    const accounts = getAccounts(c.env).map(toPublic)
    const me = accounts.find((a) => a.id === c.var.userId)!
    const partner = accounts.find((a) => a.id !== c.var.userId)!
    // Opening the app renews the session, so you sign in once per device.
    await startSession(c, me.id)
    return c.json({ me, partner })
  })

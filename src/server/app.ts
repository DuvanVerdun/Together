import { Hono } from 'hono'
import { auth } from './auth'
import type { AppContext } from './env'
import { getAccounts } from './users'

export const app = new Hono<AppContext>()
  .basePath('/api')
  .use(async (c, next) => {
    const configured = c.env.SESSION_SECRET && getAccounts(c.env).every((a) => a.password)
    if (!configured) return c.json({ error: 'Server is not configured' }, 500)
    await next()
    // Private data: never keep it in any cache.
    c.header('Cache-Control', 'no-store')
  })
  .route('/', auth)

app.notFound((c) => c.json({ error: 'Not found' }, 404))

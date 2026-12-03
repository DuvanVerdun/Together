import { Hono } from 'hono'
import { auth } from './auth'
import { behavior } from './behavior'
import { days } from './days'
import type { AppContext } from './env'
import { proofs } from './proofs'
import { getAccounts } from './users'
import { work } from './work'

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
  .route('/days', days)
  .route('/proofs', proofs)
  .route('/work', work)
  .route('/behavior', behavior)

app.notFound((c) => c.json({ error: 'Not found' }, 404))

import type { ExecutionContext, ScheduledController } from '@cloudflare/workers-types'
import { app } from './app'
import { tick } from './cron'
import type { Env } from './env'

export default {
  fetch: app.fetch,
  scheduled(event: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(tick(env, event.scheduledTime))
  },
}

import type { Env } from './env'
import { checkWork, sendJournalNotices } from './notify'
import { getAccounts } from './users'
import { sync } from './work'

/** How often ExecutionOS is asked for new work while nobody has the app open. */
const WORK_EVERY_MINUTES = 10

/** Runs every minute. */
export async function tick(env: Env, at: number) {
  await sendJournalNotices(env, at)
  if (new Date(at).getUTCMinutes() % WORK_EVERY_MINUTES !== 0) return

  const phones = await env.DB.prepare('SELECT 1 FROM push_tokens LIMIT 1').first()
  if (!phones) return
  await Promise.all(getAccounts(env).map(({ id }) => sync(env, id)))
  await checkWork(env, new Date(at))
}

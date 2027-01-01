import type { Context } from 'hono'
import {
  doneCount,
  emptyDay,
  HABITS,
  isDone,
  JOURNALS,
  type Day,
  type DayPatch,
  type Habit,
  type Journal,
  type LoggedDay,
} from '../shared/day'
import { noticeText, type Notice, type NoticeLanguage } from '../shared/notices'
import type { WorkSession } from '../shared/work'
import type { AppContext, Env } from './env'
import { listDays } from './store'
import { getAccounts } from './users'

export const PUSH_URL = 'https://exp.host/--/api/v2/push/send'
/** How long your journal must be quiet before your partner hears about it. */
export const JOURNAL_QUIET_MS = 5 * 60_000

/** Runs after the reply is sent. A failed notification never fails the request. */
export async function later(c: Context<AppContext>, task: Promise<unknown>) {
  const safe = task.catch((cause) => console.error('Could not notify', cause))
  try {
    c.executionCtx.waitUntil(safe)
  } catch {
    await safe
  }
}

/** Tells the partner of `actorId` on every phone they signed in on. */
async function notify(env: Env, actorId: string, notice: Notice) {
  const accounts = getAccounts(env)
  const actor = accounts.find((account) => account.id === actorId)!
  const partner = accounts.find((account) => account.id !== actorId)!
  const { results } = await env.DB.prepare(
    'SELECT token, language FROM push_tokens WHERE user_id = ?',
  )
    .bind(partner.id)
    .all<{ token: string; language: NoticeLanguage }>()
  if (results.length === 0) return

  const response = await fetch(PUSH_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(
      results.map(({ token, language }) => ({
        to: token,
        body: noticeText(notice, actor.name, language),
        channelId: 'partner',
        sound: 'default',
        priority: 'high',
      })),
    ),
    signal: AbortSignal.timeout(10_000),
  })
  if (!response.ok) throw new Error(`Push service answered ${response.status}`)

  const reply = (await response.json()) as { data?: { details?: { error?: string } }[] }
  for (const [index, ticket] of (reply.data ?? []).entries()) {
    if (ticket.details?.error !== 'DeviceNotRegistered') continue
    await env.DB.prepare('DELETE FROM push_tokens WHERE token = ?')
      .bind(results[index]!.token)
      .run()
  }
}

/** Claims a notice, so the same thing is told only once a day. */
async function claim(env: Env, userId: string, date: string, kind: string): Promise<boolean> {
  const { meta } = await env.DB.prepare(
    'INSERT OR IGNORE INTO notices_sent (user_id, date, kind) VALUES (?, ?, ?)',
  )
    .bind(userId, date, kind)
    .run()
  return meta.changes > 0
}

export async function notifyOnce(
  env: Env,
  userId: string,
  date: string,
  kind: string,
  notice: Notice,
) {
  if (await claim(env, userId, date, kind)) await notify(env, userId, notice)
}

/** The fifth habit is told as a whole day, not as one more habit. */
async function habitsDone(env: Env, userId: string, day: Day, habits: Habit[]) {
  if (habits.length === 0) return
  if (doneCount(day) === HABITS.length) {
    for (const habit of habits) await claim(env, userId, day.date, habit)
    return notifyOnce(env, userId, day.date, 'all', { kind: 'all' })
  }
  for (const habit of habits) {
    await notifyOnce(env, userId, day.date, habit, { kind: 'habit', habit })
  }
}

/** The person's time zone as their phone reported it, or their partner's. */
async function timeZoneOf(env: Env, userId: string): Promise<string> {
  const row = await env.DB.prepare(
    'SELECT time_zone FROM push_tokens ORDER BY user_id = ? DESC LIMIT 1',
  )
    .bind(userId)
    .first<{ time_zone: string }>()
  return row?.time_zone ?? 'UTC'
}

const dateIn = (timeZone: string, at: Date) =>
  new Intl.DateTimeFormat('en-CA', { timeZone }).format(at)

/** Seconds of ExecutionOS work that ended on that date where the person lives. */
async function workedSeconds(env: Env, userId: string, date: string, timeZone: string) {
  const link = await env.DB.prepare('SELECT sessions FROM executionos_links WHERE user_id = ?')
    .bind(userId)
    .first<{ sessions: string }>()
  const sessions = JSON.parse(link?.sessions ?? '[]') as WorkSession[]
  return sessions
    .filter((session) => dateIn(timeZone, new Date(session.endedAt)) === date)
    .reduce((total, session) => total + session.seconds, 0)
}

async function withWork(env: Env, userId: string, day: LoggedDay): Promise<Day> {
  const seconds = await workedSeconds(env, userId, day.date, await timeZoneOf(env, userId))
  return { ...day, workMin: Math.round(seconds / 60) }
}

async function countJournal(env: Env, userId: string, date: string, kind: Journal, change: number) {
  const due = Date.now() + JOURNAL_QUIET_MS
  if (change > 0) {
    await env.DB.prepare(
      `INSERT INTO journal_pending (user_id, date, kind, added, due_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (user_id, date, kind)
       DO UPDATE SET added = added + excluded.added, due_at = excluded.due_at`,
    )
      .bind(userId, date, kind, change, due)
      .run()
    return
  }
  await env.DB.prepare(
    `UPDATE journal_pending SET added = added + ?, due_at = ?
     WHERE user_id = ? AND date = ? AND kind = ?`,
  )
    .bind(change, due, userId, date, kind)
    .run()
}

/** Tells about what a save just achieved. Journal entries wait until you stop writing. */
export async function dayChanged(
  env: Env,
  userId: string,
  before: LoggedDay,
  after: LoggedDay,
  patch: DayPatch,
) {
  for (const kind of JOURNALS) {
    if (patch[kind] === undefined) continue
    await countJournal(env, userId, after.date, kind, after[kind].length - before[kind].length)
  }

  if (after.plan && !before.plan) {
    await notifyOnce(env, userId, after.date, 'plan', { kind: 'plan' })
  }
  if (after.planDone && !before.planDone) {
    await notifyOnce(env, userId, after.date, 'planDone', { kind: 'planDone' })
  }

  const was = await withWork(env, userId, before)
  const is = await withWork(env, userId, after)
  await habitsDone(
    env,
    userId,
    is,
    HABITS.filter((habit) => isDone(is, habit) && !isDone(was, habit)),
  )
}

/** Work arrives from ExecutionOS rather than from a save, so it is looked for. */
export async function checkWork(env: Env, now = new Date()) {
  for (const { id } of getAccounts(env)) {
    const date = dateIn(await timeZoneOf(env, id), now)
    const [logged] = await listDays(env.DB, id, date, date)
    const day = await withWork(env, id, logged ?? emptyDay(date))
    if (isDone(day, 'work')) await habitsDone(env, id, day, ['work'])
  }
}

/** Sends the journal notices that have been quiet long enough. */
export async function sendJournalNotices(env: Env, now = Date.now()) {
  const { results } = await env.DB.prepare(
    'DELETE FROM journal_pending WHERE due_at <= ? RETURNING *',
  )
    .bind(now)
    .all<{ user_id: string; date: string; kind: Journal; added: number }>()

  for (const { user_id, date, kind, added } of results) {
    const [day] = await listDays(env.DB, user_id, date, date)
    const total = day?.[kind].length ?? 0
    const count = Math.min(added, total)
    if (count > 0)
      await notify(env, user_id, { kind: 'journal', journal: kind, added: count, total })
  }
}

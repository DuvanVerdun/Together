// Asks ExecutionOS for the finished sessions of whoever owns a key.
import { z } from 'zod'
import type { WorkSession } from '../shared/work'
import type { Env } from './env'

const DEFAULT_URL = 'https://executionos.onrender.com'
const PATH = '/api/integrations/work-sessions'
// ExecutionOS can take about a minute to wake up.
const TIMEOUT_MS = 60_000

// Dates arrive in UTC without saying so, like "2026-10-28T02:30:15.250".
const utcWithoutZone = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?$/)

const replySchema = z.object({
  username: z.string(),
  sessions: z.array(
    z.object({ date: utcWithoutZone, actual_time_seconds: z.number().int().min(0) }),
  ),
})

export type Reply =
  | { status: 'ok'; username: string; sessions: WorkSession[] }
  | { status: 'rejected' | 'unreachable' }

export async function readSessions(env: Env, key: string): Promise<Reply> {
  try {
    const response = await fetch(new URL(PATH, env.EXECUTIONOS_URL || DEFAULT_URL), {
      headers: { 'X-Integration-Key': key },
      // The key is never forwarded to another address.
      redirect: 'manual',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (response.status === 401) return { status: 'rejected' }
    if (!response.ok) return { status: 'unreachable' }

    const { username, sessions } = replySchema.parse(await response.json())
    return {
      status: 'ok',
      username,
      // The "Z" marks the date as UTC.
      sessions: sessions.map((session) => ({
        endedAt: `${session.date}Z`,
        seconds: session.actual_time_seconds,
      })),
    }
  } catch (cause) {
    console.error('Could not read ExecutionOS', cause)
    return { status: 'unreachable' }
  }
}

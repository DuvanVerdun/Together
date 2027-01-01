import { z } from 'zod'
import { toISODate } from './dates'
import { emptyDay, type Day, type LoggedDay } from './day'
import { readJson } from './json'

const workSessionSchema = z.object({
  /** The exact moment it ended, in UTC: "2026-10-28T02:30:00.000Z". */
  endedAt: z.string(),
  seconds: z.number(),
})
export type WorkSession = z.infer<typeof workSessionSchema>

/** One person's link to ExecutionOS, with the last copy of their sessions. */
const workLinkSchema = z.object({
  username: z.string(),
  /** How the last check went: fine, key refused, or no answer. */
  status: z.enum(['ok', 'rejected', 'unreachable']),
  sessions: z.array(workSessionSchema),
})
export type WorkLink = z.infer<typeof workLinkSchema>

/** By user id. Null: that person has not linked yet. */
export const workLinksSchema = z.record(z.string(), workLinkSchema.nullable())
export type WorkLinks = z.infer<typeof workLinksSchema>

/** The saved sessions. A damaged copy reads as empty, so the next sync downloads it again. */
export function readSessionsCopy(json: string | null | undefined): WorkSession[] {
  return readJson(json, z.array(workSessionSchema)) ?? []
}

/**
 * Minutes worked per local day, counted on the day a session ended. Rounds down after adding
 * up, as ExecutionOS does.
 */
export function minutesPerDay(sessions: WorkSession[]): Map<string, number> {
  const seconds = new Map<string, number>()
  for (const session of sessions) {
    const date = toISODate(new Date(session.endedAt))
    seconds.set(date, (seconds.get(date) ?? 0) + session.seconds)
  }
  return new Map([...seconds].map(([date, total]) => [date, Math.floor(total / 60)]))
}

/** Joins what was logged in Together with the work time of each day. */
export function addWork(
  logged: ReadonlyMap<string, LoggedDay>,
  sessions: WorkSession[],
): Map<string, Day> {
  const minutes = minutesPerDay(sessions)
  const dates = new Set([...logged.keys(), ...minutes.keys()])
  return new Map(
    [...dates].map((date) => [
      date,
      { ...(logged.get(date) ?? emptyDay(date)), workMin: minutes.get(date) ?? 0 },
    ]),
  )
}

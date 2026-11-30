// Work time is not typed: it is added up from the sessions finished in ExecutionOS.
import { toISODate } from './dates'
import { emptyDay, type Day, type LoggedDay } from './day'

export interface WorkSession {
  /** The exact moment it ended, in UTC: "2026-10-28T02:30:00.000Z". */
  endedAt: string
  seconds: number
}

/** One person's link to ExecutionOS, with the last copy of their sessions. */
export interface WorkLink {
  username: string
  /** How the last check went: fine, key refused, or no answer. */
  status: 'ok' | 'rejected' | 'unreachable'
  sessions: WorkSession[]
}

/** By user id. Null: that person has not linked yet. */
export type WorkLinks = Record<string, WorkLink | null>

/** Minutes worked on each local day. A session counts on the day it ended. */
export function minutesPerDay(sessions: WorkSession[]): Map<string, number> {
  const seconds = new Map<string, number>()
  for (const session of sessions) {
    const date = toISODate(new Date(session.endedAt))
    seconds.set(date, (seconds.get(date) ?? 0) + session.seconds)
  }
  // Whole minutes only after adding up, as ExecutionOS does.
  return new Map([...seconds].map(([date, total]) => [date, Math.floor(total / 60)]))
}

/** Joins what was logged in AccPal with the work time of each day. */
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

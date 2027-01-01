import { z } from 'zod'
import type { WorkSession } from '../shared/work'

/** The public identifiers of the ExecutionOS Firebase project. Its security rules protect the data. */
const API_KEY = 'AIzaSyApxtoJ_BPDepMBSRmclkYbuBUqcF9SNaQ'
const SIGN_IN_URL = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`
const USERS_URL =
  'https://firestore.googleapis.com/v1/projects/executionos-f62a4/databases/(default)/documents/users'
const TIMEOUT_MS = 15_000

/** Sign-in answers that mean the key is no good, as opposed to Firebase not being available. */
const REFUSED =
  /^(INVALID_LOGIN_CREDENTIALS|INVALID_PASSWORD|EMAIL_NOT_FOUND|INVALID_EMAIL|USER_DISABLED)/

const signInSchema = z.object({ idToken: z.string(), displayName: z.string() })
const errorSchema = z.object({ error: z.object({ message: z.string() }) })
const integer = z.object({ integerValue: z.coerce.number().int().min(0) })
const totalsSchema = z.tuple([
  z.object({
    result: z.object({ aggregateFields: z.object({ count: integer, seconds: integer }) }),
  }),
])
const rowsSchema = z.array(
  z.object({
    document: z
      .object({
        fields: z.object({
          date: z.object({ timestampValue: z.iso.datetime() }),
          actualTimeSeconds: integer,
        }),
      })
      .optional(),
  }),
)

const FROM_SESSIONS = { from: [{ collectionId: 'sessions' }] }
/** Sessions with time worked. */
const WORKED = {
  ...FROM_SESSIONS,
  where: {
    fieldFilter: {
      field: { fieldPath: 'actualTimeSeconds' },
      op: 'GREATER_THAN',
      value: { integerValue: '0' },
    },
  },
}

export type Reply =
  | { status: 'ok'; username: string; sessions: WorkSession[] }
  | { status: 'rejected' | 'unreachable' }

class Rejected extends Error {}

/** Redirects are not followed, so neither the key nor the token reaches another address. */
async function post(url: string, body: unknown, token?: string): Promise<Response> {
  return fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: JSON.stringify(body),
    redirect: 'manual',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
}

/** A key is "<user id>.<password>" of the account that may read that user's sessions. */
async function signIn(key: string) {
  const dot = key.indexOf('.')
  const userId = key.slice(0, dot)
  if (dot < 1 || !/^[\w-]+$/.test(userId)) throw new Rejected()

  const response = await post(SIGN_IN_URL, {
    email: `reader-${userId}@executionos.invalid`,
    password: key.slice(dot + 1),
    returnSecureToken: true,
  })
  if (response.status === 400) {
    const { error } = errorSchema.parse(await response.json())
    if (REFUSED.test(error.message)) throw new Rejected()
  }
  if (!response.ok) throw new Error(`Sign-in answered ${response.status}`)
  return { userId, ...signInSchema.parse(await response.json()) }
}

async function query(
  userId: string,
  method: string,
  body: unknown,
  token: string,
): Promise<unknown> {
  const response = await post(`${USERS_URL}/${userId}:${method}`, body, token)
  if (response.status === 403) throw new Rejected()
  if (!response.ok) throw new Error(`Firestore answered ${response.status}`)
  return response.json()
}

/**
 * Whether the saved copy has as many sessions and seconds as ExecutionOS. Asking for the totals
 * costs about one read, while asking for the sessions costs one each.
 */
async function isCurrent(userId: string, token: string, saved: WorkSession[]): Promise<boolean> {
  const [{ result }] = totalsSchema.parse(
    await query(
      userId,
      'runAggregationQuery',
      {
        structuredAggregationQuery: {
          structuredQuery: WORKED,
          aggregations: [
            { alias: 'count', count: {} },
            { alias: 'seconds', sum: { field: { fieldPath: 'actualTimeSeconds' } } },
          ],
        },
      },
      token,
    ),
  )
  const { count, seconds } = result.aggregateFields
  return (
    count.integerValue === saved.length &&
    seconds.integerValue === saved.reduce((total, session) => total + session.seconds, 0)
  )
}

/** Only when each session ended and how long it was, oldest first. */
async function listSessions(userId: string, token: string): Promise<WorkSession[]> {
  const rows = rowsSchema.parse(
    await query(
      userId,
      'runQuery',
      {
        structuredQuery: {
          ...WORKED,
          select: { fields: [{ fieldPath: 'date' }, { fieldPath: 'actualTimeSeconds' }] },
        },
      },
      token,
    ),
  )
  return rows
    .flatMap(({ document }) =>
      document
        ? [
            {
              endedAt: new Date(document.fields.date.timestampValue).toISOString(),
              seconds: document.fields.actualTimeSeconds.integerValue,
            },
          ]
        : [],
    )
    .sort((a, b) => a.endedAt.localeCompare(b.endedAt))
}

/** Finished sessions of the key's owner. The saved copy is returned if nothing changed. */
export async function readSessions(key: string, saved?: WorkSession[]): Promise<Reply> {
  try {
    const { userId, idToken, displayName } = await signIn(key)
    const sessions =
      saved && (await isCurrent(userId, idToken, saved))
        ? saved
        : await listSessions(userId, idToken)
    return { status: 'ok', username: displayName, sessions }
  } catch (cause) {
    if (cause instanceof Rejected) return { status: 'rejected' }
    console.error('Could not read ExecutionOS', cause)
    return { status: 'unreachable' }
  }
}

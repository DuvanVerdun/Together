import { z } from 'zod'
import {
  loggedDaySchema,
  publicUserSchema,
  type DayPatch,
  type LoggedDay,
  type PublicUser,
} from '../shared/day'
import { workLinksSchema, type WorkLinks } from '../shared/work'

const sessionSchema = z.object({ me: publicUserSchema, partner: publicUserSchema })
export type Session = z.infer<typeof sessionSchema>

const usersSchema = z.object({ users: z.array(publicUserSchema) })
const daysSchema = z.object({ days: z.array(loggedDaySchema) })
/** Every work request answers with both people's links. */
const linksSchema = z.object({ links: workLinksSchema })

export class ApiError extends Error {
  constructor(public status: number) {
    super(`Request failed with status ${status}`)
  }
}

/** What to tell someone whose sign-in failed. */
export function loginProblem(cause: unknown): 'wrongPassword' | 'tooManyAttempts' | 'noConnection' {
  if (!(cause instanceof ApiError)) return 'noConnection'
  if (cause.status === 401) return 'wrongPassword'
  return cause.status === 429 ? 'tooManyAttempts' : 'noConnection'
}

/** What to tell someone whose ExecutionOS key could not be linked. */
export function linkProblem(cause: unknown): 'wrongKey' | 'noAnswer' {
  return cause instanceof ApiError && cause.status === 422 ? 'wrongKey' : 'noAnswer'
}

const send = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

export type Api = ReturnType<typeof createApi>

/** The only code that talks to the server. Its replies are checked before anyone uses them. */
export function createApi(baseUrl: string) {
  let onSignedOut = () => {}

  async function request(path: string, init?: RequestInit): Promise<Response> {
    const response = await fetch(baseUrl + path, { credentials: 'include', ...init })
    if (!response.ok) {
      if (response.status === 401 && path !== '/api/login') onSignedOut()
      throw new ApiError(response.status)
    }
    return response
  }

  async function read<Schema extends z.ZodType>(
    schema: Schema,
    path: string,
    init?: RequestInit,
  ): Promise<z.output<Schema>> {
    const response = await request(path, init)
    return schema.parse(await response.json())
  }

  const workLinks = async (path: string, init?: RequestInit): Promise<WorkLinks> =>
    (await read(linksSchema, path, init)).links

  return {
    /** Called when a request fails because the session is no longer valid. */
    setSignedOutHandler(handler: () => void) {
      onSignedOut = handler
    },
    async users(): Promise<PublicUser[]> {
      return (await read(usersSchema, '/api/users')).users
    },
    session: (): Promise<Session> => read(sessionSchema, '/api/session'),
    async login(userId: string, password: string) {
      await request('/api/login', send('POST', { userId, password }))
    },
    async logout() {
      await request('/api/logout', { method: 'POST' })
    },
    async days(userId: string, from: string, to: string): Promise<LoggedDay[]> {
      return (await read(daysSchema, `/api/days?user=${userId}&from=${from}&to=${to}`)).days
    },
    async saveDay(date: string, patch: DayPatch) {
      await request(`/api/days/${date}`, send('PATCH', patch))
    },
    /** Leaves your cheer on your partner's day, for good. */
    async cheer(date: string) {
      await request(`/api/days/${date}/cheer`, { method: 'PUT' })
    },
    work: () => workLinks('/api/work'),
    syncWork: () => workLinks('/api/work/sync', { method: 'POST' }),
    linkWork: (key: string) => workLinks('/api/work/link', send('PUT', { key })),
    unlinkWork: () => workLinks('/api/work/link', { method: 'DELETE' }),
    async registerPush(token: string, language: string, timeZone: string) {
      await request('/api/push', send('PUT', { token, language, timeZone }))
    },
    async removePush(token: string) {
      await request('/api/push', send('DELETE', { token }))
    },
  }
}

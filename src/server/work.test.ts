import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { WorkLinks } from '../shared/work'
import { createTestServer, type TestServer } from './testing'

const DUVANOS_KEY = 'duvanos-id.test-password'
const RULITOS_KEY = 'rulitos-id.test-password'
const SESSION = { date: '2026-10-28T02:30:15.250Z', seconds: 1200 }
const SAVED = { endedAt: '2026-10-28T02:30:15.250Z', seconds: 1200 }

let server: TestServer
let duvanos: string
let rulitos: string
/** What the pretend ExecutionOS knows: sessions by key. The key doubles as the sign-in token. */
let accounts: Map<string, { username: string; sessions: (typeof SESSION)[] }>
let executionOS: ReturnType<typeof vi.fn<(url: URL, init: RequestInit) => Promise<Response>>>

beforeAll(async () => {
  server = await createTestServer()
})
afterAll(() => server.close())
beforeEach(async () => {
  await server.reset()
  duvanos = await server.signIn('pal1')
  rulitos = await server.signIn('pal2')
  accounts = new Map([
    [DUVANOS_KEY, { username: 'duvan', sessions: [SESSION] }],
    [RULITOS_KEY, { username: 'ruli', sessions: [] }],
  ])
  executionOS = vi.fn(async (url, init) => {
    const body = JSON.parse(init.body as string)
    if (String(url).includes('signInWithPassword')) {
      const key = `${body.email.replace(/^reader-|@.*$/g, '')}.${body.password}`
      const account = accounts.get(key)
      return account
        ? Response.json({ idToken: key, displayName: account.username })
        : Response.json({ error: { message: 'INVALID_LOGIN_CREDENTIALS' } }, { status: 400 })
    }
    const key = new Headers(init.headers).get('Authorization')!.replace('Bearer ', '')
    const { sessions } = accounts.get(key)!
    if (String(url).endsWith(':runAggregationQuery')) {
      const seconds = sessions.reduce((total, session) => total + session.seconds, 0)
      const aggregateFields = {
        count: { integerValue: String(sessions.length) },
        seconds: { integerValue: String(seconds) },
      }
      return Response.json([{ result: { aggregateFields } }])
    }
    return Response.json(
      sessions.map((session) => ({
        document: {
          fields: {
            date: { timestampValue: session.date },
            actualTimeSeconds: { integerValue: String(session.seconds) },
          },
        },
      })),
    )
  })
  vi.stubGlobal('fetch', executionOS)
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

async function call(cookie: string, method: string, path = '', body?: unknown) {
  const response = await server.request(
    `/api/work${path}`,
    body === undefined
      ? { method, headers: { Cookie: cookie } }
      : server.json(method, body, cookie),
  )
  const reply = (await response.json()) as { links: WorkLinks }
  return { status: response.status, links: reply.links }
}

/** How many requests of one kind reached ExecutionOS. */
const askedFor = (method: string) =>
  executionOS.mock.calls.filter(([url]) => String(url).includes(method)).length

const link = (cookie: string, key: string) => call(cookie, 'PUT', '/link', { key })
const read = async (cookie: string) => (await call(cookie, 'GET')).links
const open = async (cookie: string) => (await call(cookie, 'POST', '/sync')).links
/** As if the last check happened long ago. */
const later = () => server.env.DB.prepare('UPDATE executionos_links SET checked_at = 0').run()

describe('linking ExecutionOS', () => {
  it('starts with nobody linked', async () => {
    expect(await read(duvanos)).toEqual({ pal1: null, pal2: null })
    expect(await open(duvanos)).toEqual({ pal1: null, pal2: null })
    expect(executionOS).not.toHaveBeenCalled()
  })

  it('saves the sessions of a good key', async () => {
    const response = await link(duvanos, DUVANOS_KEY)

    expect(response.status).toBe(200)
    const expected = { username: 'duvan', status: 'ok', sessions: [SAVED] }
    expect(response.links.pal1).toEqual(expected)
    expect((await read(rulitos)).pal1).toEqual(expected)
    expect(askedFor(':runQuery')).toBe(1)
  })

  it('stores the key encrypted and never sends it back', async () => {
    const response = await link(duvanos, DUVANOS_KEY)
    const row = await server.env.DB.prepare('SELECT * FROM executionos_links').first()

    expect(JSON.stringify(row)).not.toContain(DUVANOS_KEY)
    expect(JSON.stringify(response)).not.toContain(DUVANOS_KEY)
    expect(JSON.stringify(await open(duvanos))).not.toContain(DUVANOS_KEY)
  })

  it('refuses a wrong key', async () => {
    expect((await link(duvanos, 'xos_wrong')).status).toBe(422)
    expect((await read(duvanos)).pal1).toBeNull()
  })

  it.each(['', 'two words', 'clave-ñ', 'x'.repeat(201)])(
    'refuses %o without asking ExecutionOS',
    async (key) => {
      expect((await link(duvanos, key)).status).toBe(422)
      expect(executionOS).not.toHaveBeenCalled()
    },
  )

  it.each([
    ['is down', () => Promise.reject(new TypeError('network'))],
    ['fails', async () => new Response('', { status: 503 })],
    ['redirects', async () => new Response('', { status: 302 })],
    ['answers nonsense', async () => Response.json({ hello: 'there' })],
    [
      'limits sign-ins',
      async () =>
        Response.json({ error: { message: 'TOO_MANY_ATTEMPTS_TRY_LATER' } }, { status: 400 }),
    ],
  ])('saves nothing when ExecutionOS %s', async (_, answer) => {
    executionOS.mockImplementation(answer)

    expect((await link(duvanos, DUVANOS_KEY)).status).toBe(502)
    expect((await read(duvanos)).pal1).toBeNull()
  })

  it('unlinks only yourself', async () => {
    await link(duvanos, DUVANOS_KEY)
    await link(rulitos, RULITOS_KEY)

    const { links } = await call(duvanos, 'DELETE', '/link')

    expect(links.pal1).toBeNull()
    expect(links.pal2).not.toBeNull()
  })

  it('requires signing in', async () => {
    for (const [method, path] of [
      ['GET', ''],
      ['POST', '/sync'],
      ['PUT', '/link'],
      ['DELETE', '/link'],
    ] as const) {
      expect((await call('', method, path)).status).toBe(401)
    }
    expect(executionOS).not.toHaveBeenCalled()
  })
})

describe('opening the app', () => {
  beforeEach(async () => {
    await link(duvanos, DUVANOS_KEY)
    await link(rulitos, RULITOS_KEY)
    await later()
    executionOS.mockClear()
  })

  it('refreshes both people and replaces the saved copy', async () => {
    accounts.get(DUVANOS_KEY)!.sessions = []
    accounts.get(RULITOS_KEY)!.sessions = [SESSION]

    const links = await open(rulitos)

    expect(links.pal1!.sessions).toEqual([])
    expect(links.pal2!.sessions).toEqual([SAVED])
    expect(askedFor('signInWithPassword')).toBe(2)
  })

  it('does not download the sessions again if the totals match', async () => {
    const links = await open(duvanos)

    expect(links.pal1!.sessions).toEqual([SAVED])
    expect(askedFor(':runAggregationQuery')).toBe(2)
    expect(askedFor(':runQuery')).toBe(0)
  })

  it('does not ask again right away', async () => {
    await Promise.all([open(duvanos), open(rulitos)])
    await open(duvanos)

    expect(askedFor('signInWithPassword')).toBe(2)
  })

  it('keeps the last copy while ExecutionOS does not answer, then recovers', async () => {
    const answer = executionOS.getMockImplementation()!
    executionOS.mockImplementation(async () => new Response('', { status: 503 }))
    expect((await open(duvanos)).pal1).toMatchObject({
      status: 'unreachable',
      sessions: [SAVED],
    })

    executionOS.mockImplementation(answer)
    await later()
    expect((await open(duvanos)).pal1).toMatchObject({ status: 'ok' })
  })

  it('notices a key that stopped working and keeps the last copy', async () => {
    accounts.delete(DUVANOS_KEY)

    const links = await open(duvanos)

    expect(links.pal1).toMatchObject({ status: 'rejected', sessions: [SAVED] })
    expect(links.pal2).toMatchObject({ status: 'ok' })
  })

  it('asks for the key again if SESSION_SECRET changed', async () => {
    const secret = server.env.SESSION_SECRET
    server.env.SESSION_SECRET = 'another-secret'
    try {
      const links = await open(await server.signIn('pal1'))
      expect(links.pal1).toMatchObject({ status: 'rejected' })
      expect(executionOS).not.toHaveBeenCalled()
    } finally {
      server.env.SESSION_SECRET = secret
    }
  })

  it('does not overwrite a link made while it was loading', async () => {
    executionOS.mockImplementation(async () => {
      await server.env.DB.prepare("UPDATE executionos_links SET key = 'newer'").run()
      return Response.json({ idToken: DUVANOS_KEY, displayName: 'old' })
    })

    const links = await open(duvanos)

    expect(links.pal1).toMatchObject({ username: 'duvan', sessions: [SAVED] })
  })
})

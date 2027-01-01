import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { tick } from './cron'
import { PUSH_URL } from './expo'
import { JOURNAL_QUIET_MS } from './notify'
import { createTestServer, type TestServer } from './testing'

let server: TestServer
let sent: { to: string; body: string }[]
let duvanos: string
let rulitos: string

const phone = 'ExponentPushToken[rulitos-phone]'
const today = new Date().toISOString().slice(0, 10)

const save = (patch: object, cookie = duvanos) =>
  server.request(`/api/days/${today}`, server.json('PATCH', patch, cookie))

const bodies = () => sent.map((message) => message.body)

beforeAll(async () => {
  server = await createTestServer()
})
afterAll(() => server.close())

beforeEach(async () => {
  await server.reset()
  sent = []
  const real = globalThis.fetch
  vi.stubGlobal('fetch', async (input: string, init?: RequestInit) => {
    if (input !== PUSH_URL) return real(input, init)
    sent.push(...JSON.parse(init!.body as string))
    return Response.json({ data: [] })
  })
  duvanos = await server.signIn('pal1')
  rulitos = await server.signIn('pal2')
  await server.request(
    '/api/push',
    server.json('PUT', { token: phone, language: 'en', timeZone: 'America/Bogota' }, rulitos),
  )
})
afterEach(() => vi.unstubAllGlobals())

describe('partner notifications', () => {
  it('tells the partner about a finished habit and the plan, once a day', async () => {
    await save({ activity: true })
    await save({ activity: false })
    await save({ activity: true })
    await save({ plan: 'Ship it' })
    await save({ planDone: true })

    expect(sent.every((message) => message.to === phone)).toBe(true)
    expect(bodies()).toEqual([
      'Duvanos completed activity',
      "Duvanos wrote today's plan",
      "Duvanos did today's plan",
    ])
  })

  it('tells about a cheer', async () => {
    await server.request(`/api/days/${today}/cheer`, server.json('PUT', {}, duvanos))
    expect(bodies()).toEqual(['Duvanos cheered you on'])
  })

  it('waits until the journal is quiet, then tells it all at once', async () => {
    await save({ gratitude: ['a', 'b'] })
    await save({ gratitude: ['a', 'b', 'c'] })
    await tick(server.env, Date.now() + 1000)
    expect(sent).toEqual([])

    await tick(server.env, Date.now() + JOURNAL_QUIET_MS + 1000)
    await save({ gratitude: ['a', 'b', 'c', 'd'] })
    await tick(server.env, Date.now() + JOURNAL_QUIET_MS + 1000)

    expect(bodies()).toEqual([
      "Duvanos wrote 3 things they're grateful for",
      "Duvanos wrote 1 thing they're grateful for (4 today)",
    ])
  })

  it('refuses a token or time zone it does not understand', async () => {
    const response = await server.request(
      '/api/push',
      server.json('PUT', { token: 'nope', language: 'en', timeZone: 'Mars' }, rulitos),
    )
    expect(response.status).toBe(400)
  })
})

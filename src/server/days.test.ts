import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { addDays } from '../shared/dates'
import { emptyDay, type Day } from '../shared/day'
import { createTestServer, type TestServer } from './testing'

let server: TestServer
let duvanos: string
let rulitos: string

beforeAll(async () => {
  server = await createTestServer()
})
afterAll(() => server.close())
beforeEach(async () => {
  await server.reset()
  duvanos = await server.signIn('pal1')
  rulitos = await server.signIn('pal2')
})

const save = (cookie: string, date: string, patch: unknown) =>
  server.request(`/api/days/${date}`, server.json('PATCH', patch, cookie))

const list = async (cookie: string, user: string) => {
  const response = await server.request(`/api/days?user=${user}&from=2026-01-01&to=2026-01-31`, {
    headers: { Cookie: cookie },
  })
  return ((await response.json()) as { days: Day[] }).days
}

const cheer = (cookie: string, date: string, method = 'PUT') =>
  server.request(`/api/days/${date}/cheer`, { method, headers: { Cookie: cookie } })

describe('daily log', () => {
  it('saves a day and reads it back', async () => {
    const changes = {
      sleep: { start: '21:00', end: '06:00' },
      meals: { breakfast: 'good', lunch: 'bad', dinner: 'skipped' },
      activity: true,
      activityNote: 'Gym',
      meditationMin: 8,
    }
    const response = await save(duvanos, '2026-01-10', changes)
    expect(response.status).toBe(200)
    const { workMin, ...logged } = emptyDay('2026-01-10')
    expect(await list(duvanos, 'pal1')).toEqual([{ ...logged, ...changes }])
  })

  it('only changes what was sent', async () => {
    await save(duvanos, '2026-01-10', { activity: true, sleep: { start: '23:00', end: '07:00' } })
    await save(duvanos, '2026-01-10', { meditationMin: 10 })
    await save(duvanos, '2026-01-10', { sleep: null })

    expect(await list(duvanos, 'pal1')).toMatchObject([
      { activity: true, meditationMin: 10, sleep: null },
    ])
  })

  it('lets your partner see your days but keeps theirs separate', async () => {
    await save(duvanos, '2026-01-10', { meditationMin: 6 })
    await save(rulitos, '2026-01-10', { meditationMin: 9 })

    expect(await list(rulitos, 'pal1')).toMatchObject([{ meditationMin: 6 }])
    expect(await list(rulitos, 'pal2')).toMatchObject([{ meditationMin: 9 }])
  })

  it('never writes to another person', async () => {
    const response = await server.request(
      '/api/days/2026-01-10?user=pal1',
      server.json('PATCH', { meditationMin: 999 }, rulitos),
    )
    expect(response.status).toBe(200)
    expect(await list(duvanos, 'pal1')).toEqual([])
  })

  it('saves a plan and its check, visible to the partner', async () => {
    await save(duvanos, '2026-01-10', { plan: '  Finish the report ' })
    expect(await list(rulitos, 'pal1')).toMatchObject([
      { plan: 'Finish the report', planDone: false },
    ])

    await save(duvanos, '2026-01-10', { planDone: true })
    expect(await list(rulitos, 'pal1')).toMatchObject([{ planDone: true }])

    await save(duvanos, '2026-01-10', { planDone: false })
    expect(await list(rulitos, 'pal1')).toMatchObject([{ planDone: false }])
  })

  it('forgets the check when the plan is erased', async () => {
    await save(duvanos, '2026-01-10', { plan: 'Study' })
    await save(duvanos, '2026-01-10', { planDone: true })
    await save(duvanos, '2026-01-10', { plan: '   ' })
    await save(duvanos, '2026-01-10', { plan: 'Cook' })

    expect(await list(duvanos, 'pal1')).toMatchObject([{ plan: 'Cook', planDone: false }])
  })

  it('never checks an empty plan', async () => {
    await save(duvanos, '2026-01-10', { planDone: true })
    expect(await list(duvanos, 'pal1')).toMatchObject([{ plan: '', planDone: false }])
  })

  it("keeps a cheer on your partner's day until taken back", async () => {
    await save(duvanos, '2026-01-10', { activity: true })

    expect((await cheer(rulitos, '2026-01-10')).status).toBe(204)
    // Editing the day afterwards keeps it.
    await save(duvanos, '2026-01-10', { meditationMin: 5 })
    expect(await list(duvanos, 'pal1')).toMatchObject([{ activity: true, cheered: true }])

    await cheer(rulitos, '2026-01-10', 'DELETE')
    expect(await list(duvanos, 'pal1')).toMatchObject([{ activity: true, cheered: false }])
  })

  it('only ever cheers the other person', async () => {
    await cheer(duvanos, '2026-01-10')

    expect(await list(duvanos, 'pal1')).toEqual([])
    expect(await list(duvanos, 'pal2')).toMatchObject([{ cheered: true }])
    expect((await save(duvanos, '2026-01-10', { cheered: true })).status).toBe(400)
  })

  it('refuses a cheer without signing in or for a day yet to come', async () => {
    const future = addDays(new Date().toISOString().slice(0, 10), 3)
    expect((await cheer('', '2026-01-10')).status).toBe(401)
    expect((await cheer(duvanos, future)).status).toBe(400)
  })

  it('requires signing in', async () => {
    expect((await save('', '2026-01-10', { meditationMin: 1 })).status).toBe(401)
    expect((await server.request('/api/days?from=2026-01-01&to=2026-01-31')).status).toBe(401)
  })

  it('rejects bad input', async () => {
    const future = addDays(new Date().toISOString().slice(0, 10), 3)
    expect((await save(duvanos, '2026-01-10', { meditationMin: -5 })).status).toBe(400)
    expect((await save(duvanos, '2026-01-10', { workMin: 5 })).status).toBe(400)
    expect((await save(duvanos, '2026-02-31', { meditationMin: 5 })).status).toBe(400)
    expect((await save(duvanos, future, { meditationMin: 5 })).status).toBe(400)
    const unknown = await server.request('/api/days?user=x&from=2026-01-01&to=2026-01-31', {
      headers: { Cookie: duvanos },
    })
    expect(unknown.status).toBe(404)
  })
})

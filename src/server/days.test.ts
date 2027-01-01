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

const list = async (cookie: string, user: string, from = '2026-01-01', to = '2026-01-31') => {
  const response = await server.request(`/api/days?user=${user}&from=${from}&to=${to}`, {
    headers: { Cookie: cookie },
  })
  return ((await response.json()) as { days: Day[] }).days
}

/** The plan and the journal only take today, so their tests write to it. */
const today = () => new Date().toISOString().slice(0, 10)
const listToday = (cookie: string, user: string) => list(cookie, user, today(), today())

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
    const { workMin: _, ...logged } = emptyDay('2026-01-10')
    expect(await list(duvanos, 'pal1')).toEqual([{ ...logged, ...changes, proofs: [] }])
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
    await save(duvanos, today(), { plan: '  Finish the report ' })
    expect(await listToday(rulitos, 'pal1')).toMatchObject([
      { plan: 'Finish the report', planDone: false },
    ])

    await save(duvanos, today(), { planDone: true })
    expect(await listToday(rulitos, 'pal1')).toMatchObject([{ planDone: true }])

    await save(duvanos, today(), { planDone: false })
    expect(await listToday(rulitos, 'pal1')).toMatchObject([{ planDone: false }])
  })

  it('forgets the check when the plan is erased', async () => {
    await save(duvanos, today(), { plan: 'Study' })
    await save(duvanos, today(), { planDone: true })
    await save(duvanos, today(), { plan: '   ' })
    await save(duvanos, today(), { plan: 'Cook' })

    expect(await listToday(duvanos, 'pal1')).toMatchObject([{ plan: 'Cook', planDone: false }])
  })

  it('never checks an empty plan', async () => {
    await save(duvanos, today(), { planDone: true })
    expect(await listToday(duvanos, 'pal1')).toMatchObject([{ plan: '', planDone: false }])
  })

  it('keeps past plans read only, but still allows the habits', async () => {
    const old = addDays(today(), -5)
    expect((await save(duvanos, old, { plan: 'Too late' })).status).toBe(403)
    expect((await save(duvanos, old, { planDone: true })).status).toBe(403)
    expect((await save(duvanos, old, { gratitude: ['Too late'] })).status).toBe(403)
    expect((await save(duvanos, old, { plan: 'x', meditationMin: 5 })).status).toBe(403)
    expect(await list(duvanos, 'pal1', old, old)).toEqual([])

    expect((await save(duvanos, old, { meditationMin: 5 })).status).toBe(200)
    expect(await list(duvanos, 'pal1', old, old)).toMatchObject([{ meditationMin: 5, plan: '' }])
  })

  it('allows every day that could be today in some time zone', async () => {
    for (const offset of [-1, 0, 1]) {
      const date = addDays(today(), offset)
      expect((await save(duvanos, date, { plan: 'Fine' })).status).toBe(200)
    }
    expect((await save(duvanos, addDays(today(), -2), { plan: 'Late' })).status).toBe(403)
  })

  it('does not touch a plan that was written on a day that is now past', async () => {
    const old = addDays(today(), -9)
    await server.env.DB.prepare(
      "INSERT INTO days (user_id, date, plan, plan_done) VALUES ('pal1', ?, 'Written back then', 1)",
    )
      .bind(old)
      .run()
    await save(duvanos, old, { meditationMin: 3 })

    expect(await list(duvanos, 'pal1', old, old)).toMatchObject([
      { plan: 'Written back then', planDone: true, meditationMin: 3 },
    ])
  })

  it('saves the journal lists cleaned, and keeps them apart from the habits', async () => {
    const day = today()
    await save(duvanos, day, { meditationMin: 4 })
    const response = await save(duvanos, day, {
      gratitude: ['  Coffee  ', '', 'Sunshine', '   '],
      wins: ['Shipped it'],
    })
    expect(response.status).toBe(200)
    expect(((await response.json()) as { day: Day }).day).toMatchObject({
      gratitude: ['Coffee', 'Sunshine'],
      wins: ['Shipped it'],
      meditationMin: 4,
    })

    await save(duvanos, day, { wins: [] })
    expect(await listToday(rulitos, 'pal1')).toMatchObject([
      { gratitude: ['Coffee', 'Sunshine'], wins: [], meditationMin: 4 },
    ])
  })

  it('starts every day with empty lists, also for days saved before the journal existed', async () => {
    await server.env.DB.prepare(
      "INSERT INTO days (user_id, date, activity) VALUES ('pal1', '2026-01-04', 1)",
    ).run()
    expect(await list(duvanos, 'pal1')).toMatchObject([{ activity: true, gratitude: [], wins: [] }])
  })

  it('reads a damaged list as empty instead of failing', async () => {
    await server.env.DB.prepare(
      "INSERT INTO days (user_id, date, gratitude, wins) VALUES ('pal1', '2026-01-05', 'not json', '{\"a\":1}')",
    ).run()
    expect(await list(duvanos, 'pal1')).toMatchObject([{ gratitude: [], wins: [] }])
  })

  it('rejects journal lists that are too long, too big or not text', async () => {
    const day = today()
    expect((await save(duvanos, day, { gratitude: ['x'.repeat(201)] })).status).toBe(400)
    expect((await save(duvanos, day, { wins: Array(31).fill('a') })).status).toBe(400)
    expect((await save(duvanos, day, { wins: [1] })).status).toBe(400)
    expect((await save(duvanos, day, { gratitude: 'text' })).status).toBe(400)
    expect(await listToday(duvanos, 'pal1')).toEqual([])
  })

  it('never writes the journal of another person', async () => {
    await server.request(
      `/api/days/${today()}?user=pal1`,
      server.json('PATCH', { gratitude: ['Not yours'] }, rulitos),
    )
    expect(await listToday(duvanos, 'pal1')).toEqual([])
    expect(await listToday(rulitos, 'pal2')).toMatchObject([{ gratitude: ['Not yours'] }])
  })

  it("keeps a cheer on your partner's day for good", async () => {
    await save(duvanos, '2026-01-10', { activity: true })

    expect((await cheer(rulitos, '2026-01-10')).status).toBe(204)
    await save(duvanos, '2026-01-10', { meditationMin: 5 })
    expect(await list(duvanos, 'pal1')).toMatchObject([{ activity: true, cheered: true }])

    expect((await cheer(rulitos, '2026-01-10', 'DELETE')).status).toBe(404)
    expect(await list(duvanos, 'pal1')).toMatchObject([{ activity: true, cheered: true }])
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

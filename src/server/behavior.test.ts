import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createSkill } from '../shared/behavior'
import { MAX_CHARS } from './behavior'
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

const save = (cookie: string, data: unknown, savedAt: number) =>
  server.request('/api/behavior', server.json('PUT', { data, savedAt }, cookie))

const read = async (cookie: string, user?: string) => {
  const response = await server.request(`/api/behavior${user ? `?user=${user}` : ''}`, {
    headers: { Cookie: cookie },
  })
  return { status: response.status, body: (await response.json()) as Record<string, unknown> }
}

describe('behavior tree', () => {
  it('starts empty', async () => {
    expect((await read(duvanos)).body).toEqual({ data: null, savedAt: 0 })
  })

  it('saves your tree and reads it back', async () => {
    const skill = createSkill('Get users', { target: 3 })
    expect((await save(duvanos, [skill], 10)).status).toBe(204)
    expect((await read(duvanos)).body).toEqual({ data: [skill], savedAt: 10 })
  })

  it("lets your partner read it but never write it, and keeps each tree apart", async () => {
    await save(duvanos, [createSkill('Mine')], 10)
    await save(rulitos, [createSkill('Hers')], 11)

    const titles = async (cookie: string, user: string) =>
      ((await read(cookie, user)).body.data as { title: string }[]).map((s) => s.title)
    expect(await titles(rulitos, 'pal1')).toEqual(['Mine'])
    expect(await titles(duvanos, 'pal2')).toEqual(['Hers'])
    expect(await titles(duvanos, 'pal1')).toEqual(['Mine'])

    // A body that names another user changes nothing: you only ever write your own.
    const attempt = server.json('PUT', { data: [], savedAt: 99, userId: 'pal2', user: 'pal2' }, duvanos)
    await server.request('/api/behavior?user=pal2', attempt)
    expect(await titles(rulitos, 'pal2')).toEqual(['Hers'])
  })

  it('refuses an older save and returns the newer tree', async () => {
    await save(duvanos, [createSkill('New')], 20)
    const stale = await save(duvanos, [createSkill('Old')], 10)
    expect(stale.status).toBe(409)
    expect(((await stale.json()) as { savedAt: number }).savedAt).toBe(20)
    expect(((await read(duvanos)).body.data as { title: string }[])[0]!.title).toBe('New')
  })

  it('cleans what it stores', async () => {
    await save(duvanos, [{ title: 'ok', target: -4 }, 5, null], 10)
    expect((await read(duvanos)).body.data).toMatchObject([{ title: 'ok', target: 0, kids: [] }])
  })

  it('rejects bad requests', async () => {
    expect((await save(duvanos, 'nope', 10)).status).toBe(400)
    expect((await save(duvanos, [], -1)).status).toBe(400)
    expect((await read(duvanos, 'someone-else')).status).toBe(404)
    const huge = [createSkill('x'.repeat(MAX_CHARS))]
    expect((await save(duvanos, huge, 10)).status).toBe(413)
  })

  it('needs a signed-in person', async () => {
    expect((await server.request('/api/behavior')).status).toBe(401)
    expect((await save('', [], 1)).status).toBe(401)
  })
})

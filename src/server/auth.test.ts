import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { app } from './app'
import { MAX_FAILURES } from './auth'
import { createTestServer, type TestServer } from './testing'

let server: TestServer
beforeAll(async () => {
  server = await createTestServer()
})
afterAll(() => server.close())
beforeEach(() => server.reset())

const login = (userId: string, password: string) =>
  server.request('/api/login', server.json('POST', { userId, password }))

describe('login', () => {
  it('lists the two people without any secrets', async () => {
    const response = await server.request('/api/users')
    expect(await response.json()).toEqual({
      users: [
        { id: 'pal1', name: 'Duvanos', defaultColor: 'blue' },
        { id: 'pal2', name: 'Rulitos', defaultColor: 'pink' },
      ],
    })
  })

  it('sets an HttpOnly session cookie', async () => {
    const response = await login('pal1', 'duvanos-test-pass')
    expect(response.status).toBe(204)
    const cookie = response.headers.get('Set-Cookie')
    expect(cookie).toContain('HttpOnly')
    expect(cookie).toContain('SameSite=Lax')
  })

  it("rejects a wrong password, including the partner's", async () => {
    expect((await login('pal1', 'nope')).status).toBe(401)
    expect((await login('pal1', 'rulitos-test-pass')).status).toBe(401)
    expect((await login('pal3', 'duvanos-test-pass')).status).toBe(401)
  })

  it('blocks password guessing', async () => {
    for (let i = 0; i < MAX_FAILURES; i++) await login('pal1', 'guess')
    expect((await login('pal1', 'duvanos-test-pass')).status).toBe(429)
    expect((await login('pal2', 'rulitos-test-pass')).status).toBe(204)
  })
})

describe('session', () => {
  it('knows who you are and who your partner is', async () => {
    const cookie = await server.signIn('pal2')
    const response = await server.request('/api/session', { headers: { Cookie: cookie } })
    expect(await response.json()).toMatchObject({
      me: { name: 'Rulitos' },
      partner: { name: 'Duvanos' },
    })
  })

  it('requires a valid cookie', async () => {
    expect((await server.request('/api/session')).status).toBe(401)
    const forged = 'together_session=pal1.9999999999999.forged'
    expect((await server.request('/api/session', { headers: { Cookie: forged } })).status).toBe(401)
  })

  it('can be closed', async () => {
    const response = await server.request('/api/logout', { method: 'POST' })
    expect(response.headers.get('Set-Cookie')).toContain('Max-Age=0')
  })

  it('refuses to run without secrets', async () => {
    const response = await app.request('/api/users', {}, { DB: server.env.DB })
    expect(response.status).toBe(500)
  })
})

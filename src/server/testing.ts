import { readdirSync, readFileSync } from 'node:fs'
import { getPlatformProxy } from 'wrangler'
import { app } from './app'
import type { Env } from './env'

/** The real app against an in-memory D1 database. */
export async function createTestServer() {
  const proxy = await getPlatformProxy<Env>({ persist: false })
  const env: Env = {
    DB: proxy.env.DB,
    SESSION_SECRET: 'test-session-secret',
    PAL1_NAME: 'Duvanos',
    PAL1_PASSWORD: 'duvanos-test-pass',
    PAL2_NAME: 'Rulitos',
    PAL2_PASSWORD: 'rulitos-test-pass',
  }

  for (const file of readdirSync('migrations').sort()) {
    const sql = readFileSync(`migrations/${file}`, 'utf8').replace(/--.*$/gm, '')
    for (const statement of sql.split(';').filter((s) => s.trim())) {
      await env.DB.prepare(statement).run()
    }
  }

  const request = async (path: string, init: RequestInit = {}) => app.request(path, init, env)

  const json = (method: string, body: unknown, cookie = ''): RequestInit => ({
    method,
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify(body),
  })

  /** Signs in and returns the Cookie header to send afterwards. */
  const signIn = async (userId: 'pal1' | 'pal2') => {
    const password = userId === 'pal1' ? env.PAL1_PASSWORD : env.PAL2_PASSWORD
    const response = await request('/api/login', json('POST', { userId, password }))
    return response.headers.get('Set-Cookie')!.split(';')[0]!
  }

  const reset = async () => {
    for (const table of [
      'days',
      'login_failures',
      'executionos_links',
      'push_tokens',
      'notices_sent',
      'journal_pending',
    ]) {
      await env.DB.prepare(`DELETE FROM ${table}`).run()
    }
  }

  return { env, request, json, signIn, reset, close: () => proxy.dispose() }
}

export type TestServer = Awaited<ReturnType<typeof createTestServer>>

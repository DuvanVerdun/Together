import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { PROOF_MAX_BYTES } from '../shared/day'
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

const image = new Uint8Array([0xff, 0xd8, 0xff, 0x00, 0x7f, 0x80])
const url = '/api/proofs/2026-01-10/sleep'

const upload = (cookie: string, body: Uint8Array<ArrayBuffer> = image, type = 'image/jpeg') =>
  server.request(url, { method: 'PUT', headers: { Cookie: cookie, 'Content-Type': type }, body })

const download = (cookie: string, user = 'pal1') =>
  server.request(`${url}?user=${user}`, { headers: { Cookie: cookie } })

const dayList = async () => {
  const response = await server.request('/api/days?from=2026-01-10&to=2026-01-10', {
    headers: { Cookie: duvanos },
  })
  return response.json()
}

describe('proof screenshots', () => {
  it('stores an image the partner can see', async () => {
    expect((await upload(duvanos)).status).toBe(204)

    const response = await download(rulitos)
    expect(response.headers.get('Content-Type')).toBe('image/jpeg')
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(image)
    expect(await dayList()).toMatchObject({ days: [{ proofs: ['sleep'] }] })
  })

  it('can only be removed by its owner', async () => {
    await upload(duvanos)

    await server.request(url, { method: 'DELETE', headers: { Cookie: rulitos } })
    expect((await download(duvanos)).status).toBe(200)

    await server.request(url, { method: 'DELETE', headers: { Cookie: duvanos } })
    expect((await download(duvanos)).status).toBe(404)
  })

  it('requires signing in', async () => {
    expect((await upload('')).status).toBe(401)
    expect((await download('')).status).toBe(401)
  })

  it('accepts only reasonably sized images', async () => {
    expect((await upload(duvanos, image, 'text/html')).status).toBe(415)
    expect((await upload(duvanos, new Uint8Array(PROOF_MAX_BYTES + 1))).status).toBe(413)
    expect((await upload(duvanos, new Uint8Array())).status).toBe(413)
  })
})

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { emptyDay } from '../shared/day'
import { ApiError, createApi } from './api'

const api = createApi('')

const reply = (status: number, body?: unknown) =>
  Promise.resolve(new Response(body === undefined ? null : JSON.stringify(body), { status }))

describe('api', () => {
  const fetchMock = vi.fn<(path: string, init?: RequestInit) => Promise<Response>>()

  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
    api.setSignedOutHandler(() => {})
  })

  it('reads a person history from the server', async () => {
    const { workMin: _, ...day } = emptyDay('2026-12-01')
    fetchMock.mockReturnValue(reply(200, { days: [{ ...day, proofs: [] }] }))

    expect(await api.days('pal1', '2026-12-01', '2026-12-15')).toEqual([day])
    expect(fetchMock.mock.calls[0]![0]).toBe('/api/days?user=pal1&from=2026-12-01&to=2026-12-15')
  })

  it('fills in what an older server does not send', async () => {
    const { workMin: _, snacks, gratitude, wins, ...old } = emptyDay('2026-12-01')
    fetchMock.mockReturnValue(reply(200, { days: [old] }))

    expect(await api.days('pal1', 'a', 'b')).toEqual([{ ...old, snacks, gratitude, wins }])
  })

  it('refuses a reply that is not what it asked for', async () => {
    fetchMock.mockReturnValue(reply(200, { days: 'none' }))

    await expect(api.days('pal1', 'a', 'b')).rejects.toThrow()
  })

  it('sends only what changed when saving a day', async () => {
    fetchMock.mockReturnValue(reply(204))

    await api.saveDay('2026-12-15', { meditationMin: 5 })

    const [path, init] = fetchMock.mock.calls[0]!
    expect(path).toBe('/api/days/2026-12-15')
    expect(init).toMatchObject({ method: 'PATCH', body: '{"meditationMin":5}' })
  })

  it('keeps the login cookie on every request', async () => {
    fetchMock.mockReturnValue(reply(200, { users: [] }))

    await api.users()

    expect(fetchMock.mock.calls[0]![1]).toMatchObject({ credentials: 'include' })
  })

  it('fails with the status of a refused request', async () => {
    fetchMock.mockReturnValue(reply(429))

    await expect(api.login('pal1', 'x')).rejects.toMatchObject({ status: 429 })
    await expect(api.login('pal1', 'x')).rejects.toBeInstanceOf(ApiError)
  })

  it('tells the app when the session ran out', async () => {
    const signedOut = vi.fn()
    api.setSignedOutHandler(signedOut)
    fetchMock.mockReturnValue(reply(401))

    await expect(api.days('pal1', 'a', 'b')).rejects.toBeInstanceOf(ApiError)

    expect(signedOut).toHaveBeenCalledTimes(1)
  })

  it('does not call a wrong password a lost session', async () => {
    const signedOut = vi.fn()
    api.setSignedOutHandler(signedOut)
    fetchMock.mockReturnValue(reply(401))

    await expect(api.login('pal1', 'wrong')).rejects.toBeInstanceOf(ApiError)

    expect(signedOut).not.toHaveBeenCalled()
  })
})

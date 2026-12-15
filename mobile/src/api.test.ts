import { api, ApiError, setSignedOutHandler } from './api'

const reply = (status: number, body?: unknown) =>
  Promise.resolve(new Response(body === undefined ? null : JSON.stringify(body), { status }))

describe('api', () => {
  const fetchMock = jest.fn()

  beforeEach(() => {
    fetchMock.mockReset()
    globalThis.fetch = fetchMock
    setSignedOutHandler(() => {})
  })

  it('reads a person history from the server', async () => {
    fetchMock.mockReturnValue(reply(200, { days: [{ date: '2026-12-01' }] }))

    const days = await api.days('pal1', '2026-12-01', '2026-12-15')

    expect(days).toEqual([{ date: '2026-12-01' }])
    expect(fetchMock.mock.calls[0][0]).toBe('/api/days?user=pal1&from=2026-12-01&to=2026-12-15')
  })

  it('sends only what changed when saving a day', async () => {
    fetchMock.mockReturnValue(reply(204))

    await api.saveDay('2026-12-15', { meditationMin: 5 })

    const [path, init] = fetchMock.mock.calls[0]
    expect(path).toBe('/api/days/2026-12-15')
    expect(init).toMatchObject({ method: 'PATCH', body: '{"meditationMin":5}' })
  })

  it('keeps the login cookie on every request', async () => {
    fetchMock.mockReturnValue(reply(200, { users: [] }))

    await api.users()

    expect(fetchMock.mock.calls[0][1]).toMatchObject({ credentials: 'include' })
  })

  it('fails with the status of a refused request', async () => {
    fetchMock.mockReturnValue(reply(429))

    await expect(api.login('pal1', 'x')).rejects.toMatchObject({ status: 429 })
    await expect(api.login('pal1', 'x')).rejects.toBeInstanceOf(ApiError)
  })

  it('tells the app when the session ran out', async () => {
    const signedOut = jest.fn()
    setSignedOutHandler(signedOut)
    fetchMock.mockReturnValue(reply(401))

    await expect(api.days('pal1', 'a', 'b')).rejects.toBeInstanceOf(ApiError)

    expect(signedOut).toHaveBeenCalledTimes(1)
  })

  it('does not call a wrong password a lost session', async () => {
    const signedOut = jest.fn()
    setSignedOutHandler(signedOut)
    fetchMock.mockReturnValue(reply(401))

    await expect(api.login('pal1', 'wrong')).rejects.toBeInstanceOf(ApiError)

    expect(signedOut).not.toHaveBeenCalled()
  })

  it('uploads a screenshot as the raw image', async () => {
    fetchMock.mockReturnValue(reply(204))
    const image = new Blob(['x'], { type: 'image/webp' })

    await api.uploadProof('2026-12-15', 'sleep', image, 'image/webp')

    const [path, init] = fetchMock.mock.calls[0]
    expect(path).toBe('/api/proofs/2026-12-15/sleep')
    expect(init).toMatchObject({ method: 'PUT', headers: { 'Content-Type': 'image/webp' }, body: image })
  })

  it('points the screenshot address at the right person and version', () => {
    expect(api.proofUrl('pal2', '2026-12-15', 'activity', 3)).toBe(
      '/api/proofs/2026-12-15/activity?user=pal2&v=3',
    )
  })
})

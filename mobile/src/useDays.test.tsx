import { act, renderHook, waitFor } from '@testing-library/react-native'
import { api } from './api'
import { useDays } from './useDays'

jest.mock('./api', () => ({
  api: { days: jest.fn(), saveDay: jest.fn(), uploadProof: jest.fn(), removeProof: jest.fn(), cheer: jest.fn() },
}))
jest.mock('./hooks', () => ({ useRefresh: jest.fn() }))
jest.mock('./image', () => ({ compressImage: jest.fn(), PROOF_MIME: 'image/webp' }))

const server = jest.mocked(api)
const TODAY = '2026-12-15'

describe('useDays', () => {
  beforeEach(() => {
    jest.resetAllMocks()
    server.days.mockResolvedValue([])
    server.saveDay.mockResolvedValue(undefined)
  })

  it('shows a change at once and sends it to the server', async () => {
    const { result } = await renderHook(() => useDays('pal1', TODAY))
    await act(async () => result.current.reload())
    await waitFor(() => expect(result.current.state).toBe('ready'))

    await act(async () => result.current.save(TODAY, { meditationMin: 10 }))

    expect(result.current.days.get(TODAY)?.meditationMin).toBe(10)
    expect(server.saveDay).toHaveBeenCalledWith(TODAY, { meditationMin: 10 })
  })

  it('sends quick taps one after another, in order', async () => {
    const order: number[] = []
    let release = () => {}
    server.saveDay.mockImplementationOnce(
      (_date, patch) =>
        new Promise<void>((resolve) => {
          release = () => {
            order.push(patch.meditationMin as number)
            resolve()
          }
        }),
    )
    server.saveDay.mockImplementation(async (_date, patch) => {
      order.push(patch.meditationMin as number)
    })
    const { result } = await renderHook(() => useDays('pal1', TODAY))

    await act(async () => {
      result.current.save(TODAY, { meditationMin: 5 })
      result.current.save(TODAY, { meditationMin: 10 })
    })
    expect(server.saveDay).toHaveBeenCalledTimes(1)

    await act(async () => release())
    await waitFor(() => expect(server.saveDay).toHaveBeenCalledTimes(2))
    expect(order).toEqual([5, 10])
  })

  it('says so and reloads when a change cannot be saved', async () => {
    server.saveDay.mockRejectedValueOnce(new Error('offline'))
    const { result } = await renderHook(() => useDays('pal1', TODAY))

    await act(async () => result.current.save(TODAY, { meditationMin: 10 }))

    await waitFor(() => expect(result.current.failed).toBe(true))
    expect(server.days).toHaveBeenCalled()
  })

  it('keeps your newest change when an older load arrives late', async () => {
    let finishLoad: (days: never[]) => void = () => {}
    server.days.mockReturnValueOnce(new Promise((resolve) => (finishLoad = resolve)))
    const { result } = await renderHook(() => useDays('pal1', TODAY))

    await act(async () => result.current.reload())
    await act(async () => result.current.save(TODAY, { meditationMin: 10 }))
    await act(async () => finishLoad([]))

    expect(result.current.days.get(TODAY)?.meditationMin).toBe(10)
  })
})

import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createApi, type Api } from './api'
import type { Platform } from './platform'
import { useDays } from './useDays'

const server = {
  days: vi.fn<Api['days']>(),
  saveDay: vi.fn<Api['saveDay']>(),
}
const platform: Platform = {
  api: { ...createApi(''), ...server },
  isOpen: () => true,
  onReturn: () => () => {},
}
const TODAY = '2026-12-15'

describe('useDays', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    server.days.mockResolvedValue([])
    server.saveDay.mockResolvedValue(undefined)
  })

  it('shows a change at once and sends it to the server', async () => {
    const { result } = renderHook(() => useDays(platform, 'pal1', TODAY))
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
            order.push(patch.meditationMin ?? 0)
            resolve()
          }
        }),
    )
    server.saveDay.mockImplementation(async (_date, patch) => {
      order.push(patch.meditationMin ?? 0)
    })
    const { result } = renderHook(() => useDays(platform, 'pal1', TODAY))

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
    const { result } = renderHook(() => useDays(platform, 'pal1', TODAY))

    await act(async () => result.current.save(TODAY, { meditationMin: 10 }))

    await waitFor(() => expect(result.current.failed).toBe(true))
    expect(server.days).toHaveBeenCalled()
  })

  it('says when what you see may be old, until the server answers again', async () => {
    const { result } = renderHook(() => useDays(platform, 'pal1', TODAY))
    await waitFor(() => expect(result.current.state).toBe('ready'))

    server.days.mockRejectedValueOnce(new Error('offline'))
    act(() => result.current.reload())
    await waitFor(() => expect(result.current.stale).toBe(true))
    expect(result.current.state).toBe('ready')

    act(() => result.current.reload())
    await waitFor(() => expect(result.current.stale).toBe(false))
  })

  it('keeps your newest change when an older load arrives late', async () => {
    let finishLoad: (days: never[]) => void = () => {}
    server.days.mockReturnValueOnce(new Promise((resolve) => (finishLoad = resolve)))
    const { result } = renderHook(() => useDays(platform, 'pal1', TODAY))

    await act(async () => result.current.reload())
    await act(async () => result.current.save(TODAY, { meditationMin: 10 }))
    await act(async () => finishLoad([]))

    expect(result.current.days.get(TODAY)?.meditationMin).toBe(10)
  })
})

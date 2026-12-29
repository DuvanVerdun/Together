import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useMeditation } from './useMeditation'

const play = vi.fn(() => Promise.resolve())

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal(
    'Audio',
    class {
      play = play
      pause() {}
    },
  )
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  play.mockClear()
})

const wait = (minutes: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(minutes * 60_000)
  })

describe('useMeditation', () => {
  it('rings and adds the minutes when the time is up', async () => {
    const onSat = vi.fn()
    const { result } = renderHook(() => useMeditation('pal1', true, onSat))
    act(() => result.current.start('2026-03-10', 5))
    play.mockClear()

    await wait(5.05)
    expect(onSat).toHaveBeenCalledExactlyOnceWith('2026-03-10', 5)
    expect(play).toHaveBeenCalledOnce()
    expect(result.current.countdown).toBeNull()
  })

  it('keeps the minutes sat when stopped early', async () => {
    const onSat = vi.fn()
    const { result } = renderHook(() => useMeditation('pal1', true, onSat))
    act(() => result.current.start('2026-03-10', 10))
    await wait(3.5)

    act(() => result.current.stop())
    expect(onSat).toHaveBeenCalledExactlyOnceWith('2026-03-10', 3)
  })

  it('carries on after the app is opened again', async () => {
    const first = renderHook(() => useMeditation('pal1', true, vi.fn()))
    act(() => first.result.current.start('2026-03-10', 5))
    first.unmount()
    await wait(8)
    play.mockClear()

    const onSat = vi.fn()
    renderHook(() => useMeditation('pal1', true, onSat))
    expect(onSat).toHaveBeenCalledExactlyOnceWith('2026-03-10', 5)
    expect(play).not.toHaveBeenCalled()
  })
})

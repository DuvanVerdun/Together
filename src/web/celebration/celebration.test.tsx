import { act, fireEvent, renderHook, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { emptyDay, type Day } from '../../shared/day'
import { indexDays } from '../../shared/stats'
import { renderUI } from '../test/render'
import { Celebration, CELEBRATION_MS, STAR_MS } from './Celebration'
import { useCelebration } from './useCelebration'

const full = (date: string): Day => ({
  ...emptyDay(date),
  workMin: 60,
  sleep: { start: '23:00', end: '07:00' },
  meals: { breakfast: 'good', lunch: 'good', dinner: 'good' },
  activity: true,
  meditationMin: 5,
})

const history = (...days: Day[]) => indexDays(days)

const watch = (days = history()) =>
  renderHook(({ days }) => useCelebration('pal1', days, '2026-03-10'), {
    initialProps: { days },
  })

describe('useCelebration', () => {
  it('starts when today reaches five out of five', () => {
    const { result, rerender } = watch(
      history({ ...full('2026-03-10'), meditationMin: 0 }),
    )
    expect(result.current.celebrating).toBe(false)

    rerender({ days: history(full('2026-03-10')) })
    expect(result.current.celebrating).toBe(true)
  })

  it('celebrates each day only once, even after reopening the app', () => {
    const first = watch(history(full('2026-03-10')))
    act(() => first.result.current.finish())

    first.rerender({ days: history() })
    first.rerender({ days: history(full('2026-03-10')) })
    expect(first.result.current.celebrating).toBe(false)

    first.unmount()
    expect(watch(history(full('2026-03-10'))).result.current.celebrating).toBe(false)
  })

  it('counts yesterday too, finished after midnight', () => {
    expect(watch(history(full('2026-03-09'))).result.current.celebrating).toBe(true)
  })

  it('stays quiet about older days', () => {
    expect(watch(history(full('2026-03-08'))).result.current.celebrating).toBe(false)
  })
})

describe('Celebration', () => {
  afterEach(() => {
    vi.useRealTimers()
    Reflect.deleteProperty(navigator, 'vibrate')
  })

  it('vibrates as the star lands and leaves by itself', () => {
    vi.useFakeTimers()
    const vibrate = vi.fn()
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true })
    const onDone = vi.fn()
    renderUI(<Celebration onDone={onDone} />)

    expect(screen.getByRole('status', { name: 'Perfect day' })).toBeInTheDocument()
    expect(vibrate).not.toHaveBeenCalled()

    act(() => vi.advanceTimersByTime(STAR_MS))
    expect(vibrate).toHaveBeenCalledOnce()
    expect(onDone).not.toHaveBeenCalled()

    act(() => vi.advanceTimersByTime(CELEBRATION_MS - STAR_MS))
    expect(onDone).toHaveBeenCalledOnce()
  })

  it('can be skipped with a tap', () => {
    const onDone = vi.fn()
    renderUI(<Celebration onDone={onDone} />)

    fireEvent.click(screen.getByRole('status', { name: 'Perfect day' }))
    expect(onDone).toHaveBeenCalledOnce()
  })
})

import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PrefsProvider } from '../prefs'
import { Opening } from './Opening'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms))
const step = () => document.querySelector('.opening')?.getAttribute('data-step')

describe('loading screen', () => {
  it('shows only the logo for a second, then the name for another, then leaves', () => {
    const onDone = vi.fn()
    render(<Opening ready offline={false} onRetry={vi.fn()} onDone={onDone} />, {
      wrapper: PrefsProvider,
    })

    wait(999)
    expect(step()).toBe('logo')
    wait(401)
    expect(step()).toBe('named')
    wait(999)
    expect(onDone).not.toHaveBeenCalled()
    wait(1)
    wait(250)
    expect(onDone).toHaveBeenCalledTimes(1)
  })

  it('stays, with no loading text, until the app is ready', () => {
    const onDone = vi.fn()
    render(<Opening ready={false} offline={false} onRetry={vi.fn()} onDone={onDone} />, {
      wrapper: PrefsProvider,
    })
    wait(10_000)

    expect(onDone).not.toHaveBeenCalled()
    expect(screen.getByText('Together')).toBeInTheDocument()
    expect(screen.queryByText('Loading…')).not.toBeInTheDocument()
  })

  it('offers to retry with no connection', () => {
    const onRetry = vi.fn()
    render(<Opening ready={false} offline onRetry={onRetry} onDone={vi.fn()} />, {
      wrapper: PrefsProvider,
    })
    wait(2400)

    fireEvent.click(screen.getByRole('button'))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })
})

import { describe, expect, it } from 'vitest'
import { formatCountdown, minutesSat, readCountdown, secondsLeft, startCountdown } from './timer'

const countdown = startCountdown('2026-03-10', 10, 0)

describe('countdown', () => {
  it('counts down to zero', () => {
    expect(secondsLeft(countdown, 500)).toBe(600)
    expect(secondsLeft(countdown, 999_999)).toBe(0)
  })

  it('counts only whole minutes sat, up to what was set', () => {
    expect(minutesSat(countdown, 59_000)).toBe(0)
    expect(minutesSat(countdown, 181_000)).toBe(3)
    expect(minutesSat(countdown, 999_999)).toBe(10)
  })

  it('shows minutes and seconds', () => {
    expect(formatCountdown(65)).toBe('1:05')
    expect(formatCountdown(3600)).toBe('1:00:00')
  })

  it('ignores anything else that was saved', () => {
    expect(readCountdown(JSON.stringify(countdown))).toEqual(countdown)
    expect(readCountdown('nope')).toBeNull()
    expect(readCountdown(null)).toBeNull()
  })
})

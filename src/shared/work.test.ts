import { describe, expect, it } from 'vitest'
import { emptyDay } from './day'
import { addWork, minutesPerDay } from './work'

const session = (endedAt: string, seconds: number) => ({ endedAt, seconds })

describe('minutesPerDay', () => {
  it('adds up every session of the same day', () => {
    const sessions = [
      session('2026-10-27T12:00:00.000Z', 3600),
      session('2026-10-27T18:00:00.000Z', 1200),
      session('2026-10-28T12:00:00.000Z', 60),
    ]
    expect([...minutesPerDay(sessions)]).toEqual([
      ['2026-10-27', 80],
      ['2026-10-28', 1],
    ])
  })

  it('uses the local day, not the UTC one', () => {
    // 02:30 UTC is still 23:30 of the day before at UTC-3.
    const sessions = [session('2026-10-28T02:30:15.250Z', 600)]
    expect([...minutesPerDay(sessions)]).toEqual([['2026-10-27', 10]])
  })

  it('counts a session that passes midnight on the day it ended', () => {
    // Started 23:00 and ended 02:00 local time.
    const sessions = [session('2026-10-28T05:00:00.000Z', 3 * 3600)]
    expect([...minutesPerDay(sessions)]).toEqual([['2026-10-28', 180]])
  })

  it('rounds down only after adding up', () => {
    const sessions = [
      session('2026-10-27T12:00:00.000Z', 90),
      session('2026-10-27T13:00:00.000Z', 90),
    ]
    expect(minutesPerDay(sessions).get('2026-10-27')).toBe(3)
  })
})

describe('addWork', () => {
  it('fills in logged days and adds days that only have work', () => {
    const logged = new Map([['2026-10-26', { ...emptyDay('2026-10-26'), activity: true }]])
    const days = addWork(logged, [session('2026-10-27T12:00:00.000Z', 3600)])

    expect(days.get('2026-10-26')).toMatchObject({ activity: true, workMin: 0 })
    expect(days.get('2026-10-27')).toEqual({ ...emptyDay('2026-10-27'), workMin: 60 })
  })
})

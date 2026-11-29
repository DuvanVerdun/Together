import { describe, expect, it } from 'vitest'
import { emptyDay, type Day } from './day'
import { indexDays, streak, summarize } from './stats'

const day = (date: string, changes: Partial<Day>): Day => ({ ...emptyDay(date), ...changes })

describe('streak', () => {
  const days = indexDays([
    day('2026-03-01', { activity: true }),
    // 2026-03-02 missed
    day('2026-03-03', { activity: true }),
    day('2026-03-04', { activity: true }),
  ])

  it('counts consecutive days ending today', () => {
    expect(streak(days, 'activity', '2026-03-04')).toBe(2)
  })

  it('stays alive while today is still pending', () => {
    expect(streak(days, 'activity', '2026-03-05')).toBe(2)
  })

  it('breaks after a full missed day', () => {
    expect(streak(days, 'activity', '2026-03-06')).toBe(0)
  })
})

describe('summarize', () => {
  const days = indexDays([
    day('2026-03-01', { workMin: 100 }), // previous period
    day('2026-03-08', {
      workMin: 240,
      sleep: { start: '23:00', end: '07:00' },
      meals: { breakfast: 'good', lunch: 'good', dinner: 'skipped' },
      activity: true,
    }),
    day('2026-03-09', {
      workMin: 120,
      sleep: { start: '01:00', end: '08:00' },
      meals: { breakfast: 'bad', lunch: null, dinner: null },
      meditationMin: 10,
    }),
    day('2026-03-10', {
      workMin: 60,
      sleep: { start: '00:00', end: '06:00' },
      meals: { breakfast: 'good', lunch: 'good', dinner: 'good' },
      activity: true,
      meditationMin: 5,
    }),
  ])
  const summary = summarize(days, '2026-03-10', 7)

  it('covers exactly the requested days', () => {
    expect(summary.dates).toHaveLength(7)
    expect(summary.dates.at(0)).toBe('2026-03-04')
    expect(summary.dates.at(-1)).toBe('2026-03-10')
  })

  it('totals work and compares with the previous period', () => {
    expect(summary.work).toEqual({
      total: 420,
      previousTotal: 100,
      averagePerWorkedDay: 140,
      daysWorked: 3,
    })
  })

  it('compares only finished days while today has no work', () => {
    const history = indexDays([
      day('2026-03-03', { workMin: 500 }), // same weekday as today, one week earlier
      day('2026-03-02', { workMin: 100 }),
    ])
    expect(summarize(history, '2026-03-10', 7).work.previousTotal).toBe(100)

    const started = indexDays([...history.values(), day('2026-03-10', { workMin: 15 })])
    expect(summarize(started, '2026-03-10', 7).work.previousTotal).toBe(600)
  })

  it('derives sleep averages', () => {
    expect(summary.sleep).toEqual({ nights: 3, average: 420, bedtime: '00:00', wakeTime: '07:00' })
  })

  it('rates eating, activity, meditation and perfect days', () => {
    expect(summary.eat).toEqual({ good: 5, bad: 1, skipped: 1, goodPercent: 71 })
    expect(summary.activity.days).toBe(2)
    expect(summary.meditation).toEqual({ total: 15, days: 2 })
    expect(summary.perfectDays).toBe(1)
  })

  it('handles an empty history', () => {
    const empty = summarize(new Map(), '2026-03-10', 30)
    expect(empty.sleep.average).toBeNull()
    expect(empty.eat.goodPercent).toBeNull()
    expect(empty.work.averagePerWorkedDay).toBe(0)
  })
})

import { describe, expect, it } from 'vitest'
import { emptyDay, type Day } from './day'
import {
  daysRecorded,
  daysSinceFirst,
  indexDays,
  isTeamDay,
  lastWeeks,
  recentHabits,
  streak,
  summarize,
  tallyPlans,
  teamStreak,
} from './stats'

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

describe('all time', () => {
  const days = indexDays([
    day('2026-03-01', {}), // Opened, but nothing recorded.
    day('2026-03-03', { meals: { breakfast: 'skipped', lunch: null, dinner: null } }),
    day('2026-03-09', { activity: true }),
  ])

  it('starts on the first day with something recorded', () => {
    expect(daysRecorded(days, '2026-03-10')).toBe(8)
    expect(daysRecorded(new Map(), '2026-03-10')).toBe(1)
  })

  it('lists the latest weeks from a Monday up to today', () => {
    // A Tuesday: one full week, then Monday and Tuesday.
    const shown = lastWeeks(days, '2026-03-10', 2)

    expect(shown).toHaveLength(9)
    expect(shown[0]!.date).toBe('2026-03-02')
    expect(shown[7]).toMatchObject({ date: '2026-03-09', activity: true })
    expect(shown[8]!.date).toBe('2026-03-10')
  })

  it('counts each habit from the first day it was done', () => {
    const week = lastWeeks(days, '2026-03-10', 2)

    expect(daysSinceFirst(week, 'activity')).toBe(2)
    expect(daysSinceFirst(week, 'meditation')).toBe(0)
  })
})

describe('tallyPlans', () => {
  const plans = [
    day('2026-03-08', { plan: 'Study', planDone: true }),
    day('2026-03-09', { plan: 'Cook' }),
    day('2026-03-09', {}),
    day('2026-03-10', { plan: 'Run' }),
  ]

  it('counts the written plans and the ones done', () => {
    expect(tallyPlans(plans, '2026-03-11')).toEqual({ done: 1, total: 3 })
  })

  it("leaves today's plan out until it is checked", () => {
    expect(tallyPlans(plans, '2026-03-10')).toEqual({ done: 1, total: 2 })

    const checked = [...plans, day('2026-03-10', { plan: 'Run', planDone: true })]
    expect(tallyPlans(checked, '2026-03-10')).toEqual({ done: 2, total: 3 })
  })
})

describe('team flame', () => {
  const three = { activity: true, meditationMin: 5, sleep: { start: '23:00', end: '07:00' } }
  const mine = indexDays([
    day('2026-03-01', three),
    day('2026-03-02', three),
    day('2026-03-03', three),
    day('2026-03-04', three),
  ])
  const theirs = indexDays([
    day('2026-03-01', three),
    day('2026-03-02', { activity: true, meditationMin: 5 }), // Only two.
    day('2026-03-03', three),
    day('2026-03-04', three),
  ])

  it('needs three habits from both', () => {
    expect(isTeamDay(mine, theirs, '2026-03-01')).toBe(true)
    expect(isTeamDay(mine, theirs, '2026-03-02')).toBe(false)
    expect(teamStreak(mine, theirs, '2026-03-04')).toBe(2)
  })

  it('stays alive until today is over', () => {
    expect(teamStreak(mine, theirs, '2026-03-05')).toBe(2)
    expect(teamStreak(mine, theirs, '2026-03-06')).toBe(0)
  })
})

describe('recentHabits', () => {
  it('adds up the habits of the last seven days only', () => {
    const days = indexDays([
      day('2026-03-03', { activity: true }), // Eight days ago.
      day('2026-03-04', { activity: true, meditationMin: 5 }),
      day('2026-03-10', { workMin: 60 }),
    ])
    expect(recentHabits(days, '2026-03-10')).toBe(3)
  })
})

describe('summarize', () => {
  const days = indexDays([
    day('2026-03-01', { workMin: 100, plan: 'Too old to count' }),
    day('2026-03-08', {
      workMin: 240,
      sleep: { start: '23:00', end: '07:00' },
      meals: { breakfast: 'good', lunch: 'good', dinner: 'skipped' },
      activity: true,
      plan: 'Study',
      planDone: true,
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

  it('counts days worked and the plans of those days', () => {
    expect(summary.work).toEqual({ days: 3 })
    expect(summary.plans).toEqual({ done: 1, total: 1 })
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
    expect(empty.plans).toEqual({ done: 0, total: 0 })
  })
})

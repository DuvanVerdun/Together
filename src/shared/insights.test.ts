import { describe, expect, it } from 'vitest'
import { emptyDay, type Day } from './day'
import {
  buckets,
  consistency,
  habitRates,
  history,
  mealMix,
  milestone,
  peakHour,
  previousDays,
  records,
  runs,
  score,
  sleepPattern,
  sleepSpans,
  teamRecord,
  topActivities,
  totals,
  weekdayAverages,
  workByHour,
  workSpans,
} from './insights'
import { indexDays } from './stats'

const day = (date: string, patch: Partial<Day> = {}): Day => ({ ...emptyDay(date), ...patch })
const three = { activity: true, meditationMin: 5, workMin: 60 }

describe('habitRates', () => {
  const days = [day('2026-03-01'), day('2026-03-02', { activity: true }), day('2026-03-03', three)]

  it('puts the strongest habit first', () => {
    expect(habitRates(days, false)[0]).toEqual({ habit: 'activity', done: 2, total: 3 })
    expect(score(habitRates(days, false))).toBe(27)
  })

  it('can measure each habit from the first day it was done', () => {
    expect(habitRates(days, true)).toContainEqual({ habit: 'work', done: 1, total: 1 })
    expect(score(habitRates(days, true))).toBe(100)
  })

  it('scores nothing as zero', () => {
    expect(score(habitRates([], false))).toBe(0)
  })
})

describe('runs', () => {
  it('does not let an unfinished today break the current streak', () => {
    expect(runs([true, true, false, true, false])).toEqual({ current: 1, longest: 2 })
    expect(runs([true, true, true])).toEqual({ current: 3, longest: 3 })
    expect(runs([true, false, false])).toEqual({ current: 0, longest: 1 })
    expect(runs([])).toEqual({ current: 0, longest: 0 })
  })
})

describe('weekdayAverages', () => {
  it('averages each weekday, Monday first', () => {
    const averages = weekdayAverages([day('2026-03-02', three), day('2026-03-09')])
    expect(averages[0]).toBe(1.5)
    expect(averages[1]).toBeNull()
  })
})

describe('time of day', () => {
  const overnight = { endedAt: '2026-10-28T05:00:00.000Z', seconds: 3 * 3600 }

  it('splits a session that passes midnight', () => {
    expect(workSpans([overnight])).toEqual([
      { date: '2026-10-27', from: 23 * 60, to: 24 * 60 },
      { date: '2026-10-28', from: 0, to: 2 * 60 },
    ])
  })

  it('splits a night that starts before midnight', () => {
    expect(sleepSpans([day('2026-03-02', { sleep: { start: '23:00', end: '07:00' } })])).toEqual([
      { date: '2026-03-01', from: 23 * 60, to: 24 * 60 },
      { date: '2026-03-02', from: 0, to: 7 * 60 },
    ])
    expect(sleepSpans([day('2026-03-02', { sleep: { start: '02:00', end: '09:00' } })])).toEqual([
      { date: '2026-03-02', from: 2 * 60, to: 9 * 60 },
    ])
  })

  it('finds the hours you work on each weekday', () => {
    const grid = workByHour([overnight], ['2026-10-27', '2026-10-28'])
    expect(grid[1]![23]).toBe(60)
    expect(grid[2]!.slice(0, 3)).toEqual([60, 60, 0])
    expect(peakHour(grid)).toBe(0)
    expect(peakHour(workByHour([], []))).toBeNull()
  })

  it('leaves out days outside the period', () => {
    expect(workByHour([overnight], ['2026-10-28'])[1]![23]).toBe(0)
  })
})

describe('sleepPattern', () => {
  it('counts rested nights and how much bedtime moves, across midnight', () => {
    const days = [
      day('2026-03-01', { sleep: { start: '23:30', end: '07:30' } }),
      day('2026-03-02', { sleep: { start: '00:30', end: '05:00' } }),
    ]
    expect(sleepPattern(days)).toEqual({ rested: 1, bedtimeSwing: 30 })
  })

  it('has no swing without nights', () => {
    expect(sleepPattern([])).toEqual({ rested: 0, bedtimeSwing: null })
  })
})

describe('meals and activities', () => {
  const days = [
    day('2026-03-01', {
      meals: { breakfast: 'good', lunch: 'bad', dinner: null },
      activity: true,
      activityNote: 'Gym',
    }),
    day('2026-03-02', { activity: true, activityNote: 'gym ' }),
    day('2026-03-03', { activity: true, activityNote: 'Run' }),
    day('2026-03-04', { activityNote: 'Unchecked' }),
  ]

  it('counts each meal apart', () => {
    expect(mealMix(days)[0]).toEqual({ meal: 'breakfast', good: 1, bad: 0, skipped: 0 })
  })

  it('ranks the activities you wrote', () => {
    expect(topActivities(days, 2)).toEqual([
      { name: 'Gym', times: 2 },
      { name: 'Run', times: 1 },
    ])
  })
})

describe('all time', () => {
  const all = indexDays([
    day('2026-03-02', { ...three, plan: 'Ship', planDone: true, cheered: true }),
    day('2026-03-03', three),
    day('2026-03-10', { workMin: 100 }),
  ])
  const days = history(all, '2026-03-10')

  it('runs from the first day with anything until today', () => {
    expect(days.map((d) => d.date)).toHaveLength(9)
    expect(history(new Map(), '2026-03-10')).toHaveLength(1)
  })

  it('adds everything up', () => {
    expect(totals(days)).toMatchObject({ workMin: 220, habits: 7, plansKept: 1, cheers: 1 })
  })

  it('keeps your best day, week and streaks', () => {
    expect(records(days)).toMatchObject({
      workDay: { value: 100, date: '2026-03-10' },
      workWeek: { value: 120, date: '2026-03-02' },
      meditation: { value: 5, date: '2026-03-02' },
      goodDays: 2,
      habits: { activity: 2, sleep: 0 },
    })
  })

  it('counts the days you both did enough', () => {
    const theirs = indexDays([day('2026-03-03', three)])
    expect(teamRecord(all, theirs, '2026-03-10')).toEqual({ days: 1, longest: 1 })
  })

  it('groups values by month', () => {
    const work = (d: Day) => d.workMin
    expect(buckets(days, work, true)).toEqual([{ date: '2026-03-01', value: 220 }])
    expect(buckets(days, work, false)).toHaveLength(9)
  })

  it('finds the period before this one', () => {
    expect(previousDays(all, '2026-03-10', 7).map((d) => d.date)).toEqual([
      '2026-02-25',
      '2026-02-26',
      '2026-02-27',
      '2026-02-28',
      '2026-03-01',
      '2026-03-02',
      '2026-03-03',
    ])
  })
})

describe('milestone', () => {
  it('shows how far the next step is', () => {
    expect(milestone(0, [10, 20])).toEqual({ earned: 0, next: 10, progress: 0 })
    expect(milestone(15, [10, 20])).toEqual({ earned: 1, next: 20, progress: 0.5 })
    expect(milestone(25, [10, 20])).toEqual({ earned: 2, next: null, progress: 1 })
  })
})

describe('consistency', () => {
  const days = indexDays<Day>([
    day('2026-03-01', three),
    day('2026-03-02', three),
    day('2026-03-03', { activity: true }),
    day('2026-03-04', three),
    day('2026-03-05', { workMin: 30 }),
  ])

  it('counts good days in a row, without an unfinished today breaking them', () => {
    expect(consistency(days, '2026-03-05').goodDays).toEqual({ current: 1, longest: 2 })
  })

  it('shows the last seven days, oldest first', () => {
    const { week } = consistency(days, '2026-03-05')
    expect(week.map(({ date }) => date)).toEqual([
      '2026-02-27',
      '2026-02-28',
      '2026-03-01',
      '2026-03-02',
      '2026-03-03',
      '2026-03-04',
      '2026-03-05',
    ])
  })

  it('measures each habit over the finished days since you started', () => {
    const { finished, shares } = consistency(days, '2026-03-05')
    expect(finished).toBe(4)
    expect(shares).toEqual({ work: 75, sleep: 0, eat: 0, activity: 100, meditation: 75 })
  })

  it('looks back 30 finished days at most', () => {
    const { finished, shares } = consistency(days, '2026-04-03')
    expect(finished).toBe(30)
    expect(shares.activity).toBe(3)
  })

  it('has no shares before the first day is over', () => {
    const { finished, shares, goodDays } = consistency(new Map(), '2026-03-05')
    expect(finished).toBe(0)
    expect(shares.work).toBeNull()
    expect(goodDays).toEqual({ current: 0, longest: 0 })
  })
})

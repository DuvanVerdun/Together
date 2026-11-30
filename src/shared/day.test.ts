import { describe, expect, it } from 'vitest'
import { addDays, countDays, daysSinceMonday, isISODate, lastDays, toISODate } from './dates'
import { dayPatchSchema, doneCount, emptyDay, isDone } from './day'

describe('dates', () => {
  it('moves across months and years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('uses the local calendar', () => {
    expect(toISODate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })

  it('validates real dates only', () => {
    expect(isISODate('2026-02-28')).toBe(true)
    expect(isISODate('2026-02-30')).toBe(false)
    expect(isISODate('yesterday')).toBe(false)
  })

  it('knows how far into its week a day is', () => {
    expect(daysSinceMonday('2026-03-09')).toBe(0)
    expect(daysSinceMonday('2026-03-15')).toBe(6)
  })

  it('counts both ends', () => {
    expect(countDays('2026-02-28', '2026-03-01')).toBe(2)
    expect(countDays('2026-03-01', '2026-03-01')).toBe(1)
  })

  it('lists the last days oldest first', () => {
    expect(lastDays('2026-01-02', 3)).toEqual(['2025-12-31', '2026-01-01', '2026-01-02'])
  })
})

describe('isDone', () => {
  const day = emptyDay('2026-01-01')

  it('starts with nothing done', () => {
    expect(doneCount(day)).toBe(0)
  })

  it('counts eating only when all meals happened', () => {
    const meals = { breakfast: 'good', lunch: 'bad', dinner: null } as const
    expect(isDone({ ...day, meals }, 'eat')).toBe(false)
    expect(isDone({ ...day, meals: { ...meals, dinner: 'skipped' } }, 'eat')).toBe(false)
    expect(isDone({ ...day, meals: { ...meals, dinner: 'good' } }, 'eat')).toBe(true)
  })

  it('keeps the plan apart from the five habits', () => {
    expect(doneCount({ ...day, plan: 'Study', planDone: true })).toBe(0)
  })

  it('reaches five out of five', () => {
    expect(
      doneCount({
        ...day,
        workMin: 1,
        sleep: { start: '23:00', end: '07:00' },
        meals: { breakfast: 'good', lunch: 'good', dinner: 'good' },
        activity: true,
        meditationMin: 5,
      }),
    ).toBe(5)
  })
})

describe('dayPatchSchema', () => {
  it('accepts partial changes', () => {
    expect(dayPatchSchema.safeParse({ meditationMin: 30 }).success).toBe(true)
    expect(dayPatchSchema.safeParse({ sleep: null }).success).toBe(true)
  })

  it.each([
    // Work time cannot be typed: it comes from ExecutionOS.
    { workMin: 30 },
    { meditationMin: -1 },
    { meditationMin: 1.5 },
    { meditationMin: 2000 },
    { sleep: { start: '25:00', end: '07:00' } },
    { sleep: { start: '07:00', end: '07:00' } },
    { meals: { breakfast: 'great', lunch: null, dinner: null } },
    { activityNote: 'x'.repeat(61) },
    { plan: 'x'.repeat(121) },
    { planDone: 'yes' },
    { userId: 'pal2' },
  ])('rejects %o', (patch) => {
    expect(dayPatchSchema.safeParse(patch).success).toBe(false)
  })
})

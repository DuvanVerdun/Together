import { describe, expect, it } from 'vitest'
import { markCelebrated, recentPerfectDays } from './celebrated'
import { emptyDay, type Day } from './day'
import { indexDays } from './stats'

const perfect = (date: string): Day => ({
  ...emptyDay(date),
  workMin: 60,
  sleep: { start: '23:00', end: '07:00' },
  meals: { breakfast: 'good', lunch: 'good', dinner: 'bad' },
  activity: true,
  meditationMin: 10,
})

describe('recentPerfectDays', () => {
  it('looks at yesterday and today only', () => {
    const days = indexDays([perfect('2026-03-08'), perfect('2026-03-09'), emptyDay('2026-03-10')])
    expect(recentPerfectDays(days, '2026-03-10')).toEqual(['2026-03-09'])
  })
})

describe('markCelebrated', () => {
  it('celebrates each date once', () => {
    const saved = markCelebrated(null, ['2026-03-09'])
    expect(saved).toBe('["2026-03-09"]')
    expect(markCelebrated(saved, ['2026-03-09'])).toBeNull()
  })

  it('keeps the last two dates', () => {
    expect(markCelebrated('["a","b"]', ['c'])).toBe('["b","c"]')
  })

  it('starts again if what was saved is damaged', () => {
    expect(markCelebrated('{oops', ['a'])).toBe('["a"]')
  })
})

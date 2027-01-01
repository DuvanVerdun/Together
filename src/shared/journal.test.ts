import { describe, expect, it } from 'vitest'
import {
  bothListsDays,
  cleanEntries,
  daysSinceFirstEntry,
  entryCount,
  hasEntries,
  isWritableDate,
  journalLevel,
  latestEntry,
  tallyJournal,
} from './journal'
import { emptyDay, type Day } from './day'
import { history, records, totals } from './insights'
import { daysRecorded, indexDays } from './stats'

const day = (date: string, patch: Partial<Day> = {}): Day => ({ ...emptyDay(date), ...patch })

const days = [
  day('2026-03-01'),
  day('2026-03-02', { gratitude: ['Coffee', 'Sun'], wins: ['Shipped it'] }),
  day('2026-03-03', { gratitude: ['Rain'] }),
  day('2026-03-04', { gratitude: ['A', 'B', 'C', 'D'], wins: ['Won', 'Won again'] }),
  day('2026-03-05'),
]

describe('cleanEntries', () => {
  it('trims, drops blanks and keeps the order', () => {
    expect(cleanEntries(['  one ', '', '   ', 'two'])).toEqual(['one', 'two'])
  })

  it('cuts what is too long and what is too many', () => {
    expect(cleanEntries(['x'.repeat(300)])[0]).toHaveLength(200)
    expect(cleanEntries(Array.from({ length: 40 }, (_, i) => `n${i}`))).toHaveLength(30)
  })
})

describe('counting', () => {
  it('knows when a day has anything written', () => {
    expect(hasEntries(days[0]!)).toBe(false)
    expect(hasEntries(days[2]!)).toBe(true)
    expect(hasEntries(day('2026-03-06', { wins: ['One'] }))).toBe(true)
  })

  it('counts one list or both', () => {
    expect(entryCount(days[1]!, 'gratitude')).toBe(2)
    expect(entryCount(days[1]!, 'wins')).toBe(1)
    expect(entryCount(days[1]!)).toBe(3)
  })

  it('shades a dot by how much was written, up to 3', () => {
    expect([0, 1, 2, 3, 8].map(journalLevel)).toEqual([0, 1, 2, 3, 3])
  })

  it('tallies entries, days written and the best day', () => {
    expect(tallyJournal(days, 'gratitude')).toEqual({
      entries: 7,
      days: 3,
      best: { date: '2026-03-04', count: 4 },
    })
    expect(tallyJournal(days, 'wins')).toMatchObject({ entries: 3, days: 2 })
    expect(tallyJournal([day('2026-03-01')], 'wins')).toEqual({ entries: 0, days: 0, best: null })
  })

  it('counts days since the first entry, that day included', () => {
    expect(daysSinceFirstEntry(days, 'gratitude')).toBe(4)
    expect(daysSinceFirstEntry(days, 'wins')).toBe(4)
    expect(daysSinceFirstEntry([day('2026-03-01')], 'wins')).toBe(0)
  })

  it('counts the days that have both lists', () => {
    expect(bothListsDays(days)).toBe(2)
  })

  it('finds the last thing written', () => {
    expect(latestEntry(days, 'gratitude')).toEqual({ date: '2026-03-04', text: 'D' })
    expect(latestEntry(days.slice(0, 3), 'wins')).toEqual({
      date: '2026-03-02',
      text: 'Shipped it',
    })
    expect(latestEntry([day('2026-03-01')], 'wins')).toBeNull()
  })
})

describe('history', () => {
  it('starts on a day with only a journal entry', () => {
    const all = indexDays([day('2026-03-02', { wins: ['One'] })])
    expect(history(all, '2026-03-04').map((d) => d.date)).toEqual([
      '2026-03-02',
      '2026-03-03',
      '2026-03-04',
    ])
    expect(daysRecorded(all, '2026-03-04')).toBe(3)
  })

  it('totals and records include both lists', () => {
    expect(totals(days)).toMatchObject({ gratitude: 7, wins: 3 })
    expect(records(days)).toMatchObject({
      gratitudeDay: { value: 4, date: '2026-03-04' },
      winsDay: { value: 2, date: '2026-03-04' },
    })
    expect(records([day('2026-03-01')])).toMatchObject({ gratitudeDay: null, winsDay: null })
  })
})

describe('indexDays from an older server', () => {
  it('fills in empty lists when the server does not send them', () => {
    const old = { ...emptyDay('2026-03-01') } as Partial<Day>
    delete old.gratitude
    delete old.wins
    const [entry] = indexDays([old as Day]).values()
    expect(entry).toMatchObject({ gratitude: [], wins: [] })
  })
})

describe('isWritableDate', () => {
  it('allows what could be today somewhere on Earth, and nothing older', () => {
    expect(isWritableDate('2026-03-09', '2026-03-10')).toBe(true)
    expect(isWritableDate('2026-03-10', '2026-03-10')).toBe(true)
    expect(isWritableDate('2026-03-11', '2026-03-10')).toBe(true)
    expect(isWritableDate('2026-03-08', '2026-03-10')).toBe(false)
  })
})

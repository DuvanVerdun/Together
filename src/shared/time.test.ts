import { describe, expect, it } from 'vitest'
import { averageClock, formatDuration, parseDuration, sleepMinutes } from './time'

describe('formatDuration', () => {
  it.each([
    [0, '0m'],
    [8, '8m'],
    [60, '1h'],
    [80, '1h 20m'],
    [240, '4h'],
  ])('formats %i minutes as %s', (minutes, label) => {
    expect(formatDuration(minutes)).toBe(label)
  })
})

describe('parseDuration', () => {
  it.each([
    ['80', 80],
    ['30m', 30],
    ['90 min', 90],
    ['4h', 240],
    ['1h 20m', 80],
    ['1h20', 80],
    ['1:20', 80],
    ['1.5h', 90],
    ['1,5 H', 90],
    ['  8M ', 8],
    ['0', 0],
  ])('reads "%s"', (text, minutes) => {
    expect(parseDuration(text)).toBe(minutes)
  })

  it.each(['', 'abc', '-5', '1:75', '25h', '1441', '1h 2h'])('rejects "%s"', (text) => {
    expect(parseDuration(text)).toBeNull()
  })
})

describe('sleepMinutes', () => {
  it('crosses midnight', () => {
    expect(sleepMinutes('21:00', '06:00')).toBe(9 * 60)
    expect(sleepMinutes('20:42', '05:09')).toBe(8 * 60 + 27)
  })

  it('works within the same day', () => {
    expect(sleepMinutes('01:00', '08:30')).toBe(450)
  })
})

describe('averageClock', () => {
  it('averages around midnight correctly', () => {
    expect(averageClock(['23:00', '01:00'])).toBe('00:00')
    expect(averageClock(['06:00', '07:00'])).toBe('06:30')
  })

  it('returns null without data', () => {
    expect(averageClock([])).toBeNull()
  })
})

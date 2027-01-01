import { expect, it } from 'vitest'
import { formatDayTitle } from './format'

it('names a day in full, or short enough for a phone', () => {
  expect(formatDayTitle('2026-09-30', 'en')).toBe('Wednesday, September 30')
  expect(formatDayTitle('2026-09-30', 'en', true)).toBe('Wed, Sep 30')
  expect(formatDayTitle('2026-09-30', 'es')).toBe('miércoles, 30 de septiembre')
  expect(formatDayTitle('2026-09-30', 'es', true)).toBe('mié, 30 sept')
})

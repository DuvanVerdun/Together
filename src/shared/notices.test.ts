import { describe, expect, it } from 'vitest'
import { noticeText } from './notices'

describe('noticeText', () => {
  it('counts what was written, with the total when there was more', () => {
    const notice = { kind: 'journal', journal: 'gratitude', added: 5, total: 10 } as const
    expect(noticeText(notice, 'Rulitos', 'en')).toBe(
      "Rulitos wrote 5 things they're grateful for (10 today)",
    )
    expect(noticeText({ ...notice, total: 5 }, 'Rulitos', 'es')).toBe(
      'Rulitos escribió 5 cosas que agradece',
    )
  })

  it('names the habit', () => {
    expect(noticeText({ kind: 'habit', habit: 'eat' }, 'Duvanos', 'en')).toBe(
      'Duvanos completed meals',
    )
  })
})

import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { readJson } from './json'

const list = z.array(z.string())

describe('readJson', () => {
  it('reads what has the right shape', () => {
    expect(readJson('["a"]', list)).toEqual(['a'])
  })

  it.each([null, undefined, '', '{broken', '{"a":1}', '[1]'])('gives null for %j', (text) => {
    expect(readJson(text, list)).toBeNull()
  })
})

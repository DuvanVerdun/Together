import { describe, expect, it } from 'vitest'
import { seal, unseal } from './vault'

describe('vault', () => {
  it('gives back what was locked', async () => {
    const sealed = await seal('secret', 'xos_my-key')
    expect(sealed).not.toContain('xos_')
    expect(await unseal('secret', sealed)).toBe('xos_my-key')
  })

  it('never locks the same text the same way twice', async () => {
    expect(await seal('secret', 'key')).not.toBe(await seal('secret', 'key'))
  })

  it('stays shut with another secret or altered data', async () => {
    const sealed = await seal('secret', 'key')
    expect(await unseal('other secret', sealed)).toBeNull()
    expect(await unseal('secret', 'not even base64!')).toBeNull()
  })
})

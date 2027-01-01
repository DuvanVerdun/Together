import type { PublicUser } from '../shared/day'
import type { Env } from './env'

export interface Account extends PublicUser {
  password: string
}

/** Together has exactly two people. They are configuration, not database rows. */
export function getAccounts(env: Env): Account[] {
  return [
    {
      id: 'pal1',
      name: env.PAL1_NAME || 'Duvanos',
      password: env.PAL1_PASSWORD ?? '',
      defaultColor: 'blue',
    },
    {
      id: 'pal2',
      name: env.PAL2_NAME || 'Rulitos',
      password: env.PAL2_PASSWORD ?? '',
      defaultColor: 'pink',
    },
  ]
}

export function toPublic({ id, name, defaultColor }: Account): PublicUser {
  return { id, name, defaultColor }
}

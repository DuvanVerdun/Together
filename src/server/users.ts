import type { PublicUser } from '../shared/day'
import type { Env } from './env'

export interface Account extends PublicUser {
  password: string
}

/** Together has exactly two people. They are configuration, not database rows. */
export function getAccounts(env: Env): [Account, Account] {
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

/** The account of `userId` and the other one. */
export function getPair(env: Env, userId: string): { me: Account; partner: Account } {
  const [first, second] = getAccounts(env)
  return userId === first.id ? { me: first, partner: second } : { me: second, partner: first }
}

export function toPublic({ id, name, defaultColor }: Account): PublicUser {
  return { id, name, defaultColor }
}

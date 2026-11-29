// A tiny in-memory stand-in for the server, for whole-app tests.
import { vi } from 'vitest'
import { emptyDay, type Day, type PublicUser } from '../../shared/day'

export const duvanos: PublicUser = { id: 'pal1', name: 'Duvanos', defaultColor: 'blue' }
export const rulitos: PublicUser = { id: 'pal2', name: 'Rulitos', defaultColor: 'pink' }

export function installFakeApi({ signedInAs = null as PublicUser | null, days = {} as Record<string, Day[]> } = {}) {
  const state = {
    me: signedInAs,
    days: new Map<string, Day[]>(Object.entries(days)),
    saved: [] as { date: string; patch: Partial<Day> }[],
    failSaves: false,
  }

  const reply = (body?: unknown, status = body === undefined ? 204 : 200) =>
    new Response(body === undefined ? null : JSON.stringify(body), { status })

  vi.stubGlobal('fetch', async (input: string, init: RequestInit = {}) => {
    const url = new URL(input, 'http://app.test')
    const method = init.method ?? 'GET'

    if (url.pathname === '/api/users') return reply({ users: [duvanos, rulitos] })
    if (url.pathname === '/api/login') {
      const { userId, password } = JSON.parse(init.body as string)
      if (password !== 'right') return reply({}, 401)
      state.me = userId === duvanos.id ? duvanos : rulitos
      return reply()
    }
    if (!state.me) return reply({}, 401)
    if (url.pathname === '/api/logout') {
      state.me = null
      return reply()
    }
    if (url.pathname === '/api/session') {
      return reply({ me: state.me, partner: state.me.id === duvanos.id ? rulitos : duvanos })
    }
    if (url.pathname === '/api/days') {
      return reply({ days: state.days.get(url.searchParams.get('user')!) ?? [] })
    }
    if (method === 'PATCH') {
      if (state.failSaves) return reply({}, 500)
      const date = url.pathname.split('/').at(-1)!
      const patch = JSON.parse(init.body as string)
      state.saved.push({ date, patch })
      const mine = state.days.get(state.me.id) ?? []
      const day = { ...(mine.find((d) => d.date === date) ?? emptyDay(date)), ...patch }
      state.days.set(state.me.id, [...mine.filter((d) => d.date !== date), day])
      return reply({ day })
    }
    return reply({}, 404)
  })

  return state
}

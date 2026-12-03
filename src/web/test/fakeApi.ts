// A tiny in-memory stand-in for the server, for whole-app tests.
import { vi } from 'vitest'
import { emptyDay, type Day, type PublicUser } from '../../shared/day'
import type { Skill } from '../../shared/behavior'
import type { WorkLink, WorkLinks, WorkSession } from '../../shared/work'

export const duvanos: PublicUser = { id: 'pal1', name: 'Duvanos', defaultColor: 'blue' }
export const rulitos: PublicUser = { id: 'pal2', name: 'Rulitos', defaultColor: 'pink' }

/** The only key the pretend ExecutionOS accepts. */
export const GOOD_KEY = 'good-key'

/** A link whose sessions ended at noon, local time, on the given days. */
export function linked(username: string, minutesByDate: Record<string, number> = {}): WorkLink {
  const sessions: WorkSession[] = Object.entries(minutesByDate).map(([date, minutes]) => ({
    endedAt: new Date(`${date}T12:00:00`).toISOString(),
    seconds: minutes * 60,
  }))
  return { username, status: 'ok', sessions }
}

export function installFakeApi({
  signedInAs = null as PublicUser | null,
  days = {} as Record<string, Day[]>,
  work = {} as WorkLinks,
  /** What linking with the good key brings. */
  account = linked('duvan'),
} = {}) {
  const state = {
    me: signedInAs,
    days: new Map<string, Day[]>(Object.entries(days)),
    work: { [duvanos.id]: null, [rulitos.id]: null, ...work } as WorkLinks,
    syncs: 0,
    saved: [] as { date: string; patch: Partial<Day> }[],
    failSaves: false,
    /** Each person's saved skills. */
    behavior: new Map<string, { data: Skill[]; savedAt: number }>(),
    behaviorSaves: [] as { data: Skill[]; savedAt: number }[],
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
    if (url.pathname.startsWith('/api/work')) {
      if (url.pathname === '/api/work/sync') state.syncs++
      if (url.pathname === '/api/work/link') {
        if (method === 'PUT' && JSON.parse(init.body as string).key !== GOOD_KEY) {
          return reply({}, 422)
        }
        state.work = { ...state.work, [state.me.id]: method === 'PUT' ? account : null }
      }
      return reply({ links: state.work })
    }
    if (url.pathname === '/api/behavior') {
      if (method === 'PUT') {
        const body = JSON.parse(init.body as string)
        state.behaviorSaves.push(body)
        state.behavior.set(state.me.id, body)
        return reply()
      }
      const stored = state.behavior.get(url.searchParams.get('user')!)
      return reply(stored ?? { data: null, savedAt: 0 })
    }
    if (url.pathname === '/api/days') {
      const { user, from, to } = Object.fromEntries(url.searchParams)
      const days = state.days.get(user!) ?? []
      return reply({ days: days.filter((d) => d.date >= from! && d.date <= to!) })
    }
    if (url.pathname.endsWith('/cheer')) {
      const date = url.pathname.split('/').at(-2)!
      const partner = state.me.id === duvanos.id ? rulitos : duvanos
      const theirs = state.days.get(partner.id) ?? []
      const day = theirs.find((d) => d.date === date) ?? emptyDay(date)
      const cheered = { ...day, cheered: method === 'PUT' }
      state.days.set(partner.id, [...theirs.filter((d) => d.date !== date), cheered])
      return reply()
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

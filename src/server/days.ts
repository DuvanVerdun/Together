import { Hono } from 'hono'
import { addDays, isISODate } from '../shared/dates'
import { dayPatchSchema, emptyDay, type DayPatch } from '../shared/day'
import { isWritableDate } from '../shared/journal'
import { requireUser } from './auth'
import { readBody } from './body'
import type { AppContext } from './env'
import { dayChanged, later, notifyOnce } from './notify'
import { listDays, saveCheer, saveDay } from './store'
import { getAccounts, getPair } from './users'

const utcDate = (now: number) => new Date(now).toISOString().slice(0, 10)

/** A real date, not in the future. Allows for timezones ahead of the server. */
function isLoggableDate(date: string, utcToday: string): boolean {
  return isISODate(date) && date <= addDays(utcToday, 1)
}

/** The plan and the journal can only be written on the day itself. */
const DAY_ONLY_FIELDS = ['plan', 'planDone', 'gratitude', 'wins'] as const

/**
 * The server has no time zone for you, so it allows the days that could be today somewhere:
 * yesterday to tomorrow in UTC. The app itself is stricter and only offers today.
 */
function touchesPastDay(date: string, patch: DayPatch, utcToday: string): boolean {
  return (
    DAY_ONLY_FIELDS.some((field) => patch[field] !== undefined) && !isWritableDate(date, utcToday)
  )
}

export const days = new Hono<AppContext>()
  .use(requireUser)
  .get('/', async (c) => {
    const { user = c.var.userId, from = '', to = '' } = c.req.query()
    if (!getAccounts(c.env).some((a) => a.id === user))
      return c.json({ error: 'Unknown user' }, 404)
    if (!isISODate(from) || !isISODate(to)) return c.json({ error: 'Invalid dates' }, 400)
    return c.json({ days: await listDays(c.env.DB, user, from, to) })
  })
  .put('/:date/cheer', async (c) => {
    const date = c.req.param('date')
    if (!isLoggableDate(date, utcDate(Date.now()))) {
      return c.json({ error: 'Invalid request' }, 400)
    }

    await saveCheer(c.env.DB, getPair(c.env, c.var.userId).partner.id, date)
    await later(c, notifyOnce(c.env, c.var.userId, date, 'cheer', { kind: 'cheer' }))
    return c.body(null, 204)
  })
  .patch('/:date', async (c) => {
    const date = c.req.param('date')
    const now = Date.now()
    const today = utcDate(now)
    const patch = await readBody(c, dayPatchSchema)
    if (!isLoggableDate(date, today) || !patch) return c.json({ error: 'Invalid request' }, 400)
    if (touchesPastDay(date, patch, today)) return c.json({ error: 'Past days are read only' }, 403)

    const [before = emptyDay(date)] = await listDays(c.env.DB, c.var.userId, date, date)
    await saveDay(c.env.DB, c.var.userId, date, patch)
    const [day = emptyDay(date)] = await listDays(c.env.DB, c.var.userId, date, date)
    if (isWritableDate(date, today)) {
      await later(c, dayChanged(c.env, c.var.userId, before, day, patch, now))
    }
    return c.json({ day })
  })

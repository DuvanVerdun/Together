import { useCallback, useMemo, useRef, useState } from 'react'
import { emptyDay, type DayPatch, type LoggedDay, type PublicUser } from '../shared/day'
import { indexDays, type DaysByDate } from '../shared/stats'
import { addWork, type WorkSession } from '../shared/work'
import { useRefresh, type Platform } from './platform'

/** Predates Together, so everything loads and Summary can show all time. */
const FIRST_DAY = '2000-01-01'
const NO_SESSIONS: WorkSession[] = []

export interface DaysApi {
  days: DaysByDate
  state: 'loading' | 'ready' | 'error'
  /** The last reload failed, so what you see may be old. */
  stale: boolean
  /** The last change could not be saved. */
  failed: boolean
  reload: () => void
  save: (date: string, patch: DayPatch) => void
  /** Only for your partner's history: your cheer on one of their days. It can't be taken back. */
  cheer: (date: string) => void
}

/** One of you, with their history. */
export interface Person {
  user: PublicUser
  history: DaysApi
}

/**
 * One person's history. Changes show instantly and are sent to the server one at
 * a time, in order, so quick taps can never overwrite each other.
 */
export function useDays(
  platform: Platform,
  userId: string,
  today: string,
  sessions = NO_SESSIONS,
): DaysApi {
  const { api } = platform
  const [logged, setLogged] = useState<ReadonlyMap<string, LoggedDay>>(() => new Map())
  const days = useMemo(() => addWork(logged, sessions), [logged, sessions])
  const [state, setState] = useState<DaysApi['state']>('loading')
  const [stale, setStale] = useState(false)
  const [failed, setFailed] = useState(false)
  const queue = useRef(Promise.resolve())
  const edits = useRef(0)

  const reload = useCallback(() => {
    /** Counted now, not when its turn comes: a change made while it waits is not on the server yet. */
    const editsBefore = edits.current
    queue.current = queue.current.then(async () => {
      try {
        const list = await api.days(userId, FIRST_DAY, today)
        if (editsBefore === edits.current) setLogged(indexDays(list))
        setState('ready')
        setStale(false)
      } catch {
        setStale(true)
        setState((current) => (current === 'ready' ? current : 'error'))
      }
    })
  }, [api, userId, today])

  useRefresh(platform, reload)

  const update = (date: string, apply: (day: LoggedDay) => LoggedDay) =>
    setLogged((current) => new Map(current).set(date, apply(current.get(date) ?? emptyDay(date))))

  function change(
    date: string,
    apply: (day: LoggedDay) => LoggedDay,
    send: () => Promise<unknown>,
  ) {
    edits.current++
    setFailed(false)
    update(date, apply)
    queue.current = queue.current.then(async () => {
      try {
        await send()
      } catch {
        setFailed(true)
        edits.current++
        reload()
      }
    })
  }

  return {
    days,
    state,
    stale,
    failed,
    reload,
    save: (date, patch) =>
      change(
        date,
        (day) => ({ ...day, ...patch }),
        () => api.saveDay(date, patch),
      ),
    cheer: (date) =>
      change(
        date,
        (day) => ({ ...day, cheered: true }),
        () => api.cheer(date),
      ),
  }
}

import { useCallback, useMemo, useRef, useState } from 'react'
import { emptyDay, type DayPatch, type LoggedDay } from '../shared/day'
import { indexDays, type DaysByDate } from '../shared/stats'
import { addWork, type WorkSession } from '../shared/work'
import { api } from './api'
import { useRefresh } from './hooks'

/** Predates Together, so everything loads and Summary can show all time. */
const FIRST_DAY = '2000-01-01'
const NO_SESSIONS: WorkSession[] = []

export interface DaysApi {
  days: DaysByDate
  state: 'loading' | 'ready' | 'error'
  /** The last change could not be saved. */
  failed: boolean
  reload: () => void
  save: (date: string, patch: DayPatch) => void
  /** Only for your partner's history: your cheer on one of their days. It can't be taken back. */
  cheer: (date: string) => void
}

/**
 * One person's history. Changes show instantly and are sent to the server one at
 * a time, in order, so quick taps can never overwrite each other.
 */
export function useDays(userId: string, today: string, sessions = NO_SESSIONS): DaysApi {
  const [logged, setLogged] = useState<ReadonlyMap<string, LoggedDay>>(() => new Map())
  const days = useMemo(() => addWork(logged, sessions), [logged, sessions])
  const [state, setState] = useState<DaysApi['state']>('loading')
  const [failed, setFailed] = useState(false)
  const queue = useRef(Promise.resolve())
  const edits = useRef(0)

  const reload = useCallback(() => {
    queue.current = queue.current.then(async () => {
      const editsBefore = edits.current
      try {
        const list = await api.days(userId, FIRST_DAY, today)
        if (editsBefore === edits.current) setLogged(indexDays(list))
        setState('ready')
      } catch {
        setState((current) => (current === 'ready' ? current : 'error'))
      }
    })
  }, [userId, today])

  useRefresh(reload)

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

import { useCallback, useEffect, useRef, useState } from 'react'
import { addDays } from '../shared/dates'
import type { Day, DayPatch, ProofKind } from '../shared/day'
import { dayOn, indexDays, type DaysByDate } from '../shared/stats'
import { api } from './api'
import { compressImage } from './image'

const HISTORY_DAYS = 365
const REFRESH_MS = 60_000

export interface DaysApi {
  days: DaysByDate
  state: 'loading' | 'ready' | 'error'
  /** The last change could not be saved. */
  failed: boolean
  reload: () => void
  save: (date: string, patch: DayPatch) => void
  addProof: (date: string, kind: ProofKind, file: File) => void
  removeProof: (date: string, kind: ProofKind) => void
}

/**
 * One person's history. Changes show instantly and are sent to the server one at
 * a time, in order, so quick taps can never overwrite each other.
 */
export function useDays(userId: string, today: string): DaysApi {
  const [days, setDays] = useState<DaysByDate>(() => new Map())
  const [state, setState] = useState<DaysApi['state']>('loading')
  const [failed, setFailed] = useState(false)
  const queue = useRef(Promise.resolve())
  const edits = useRef(0)

  const reload = useCallback(() => {
    queue.current = queue.current.then(async () => {
      const editsBefore = edits.current
      try {
        const list = await api.days(userId, addDays(today, -HISTORY_DAYS), today)
        // Skip stale data if something changed while it was loading.
        if (editsBefore === edits.current) setDays(indexDays(list))
        setState('ready')
      } catch {
        setState((current) => (current === 'ready' ? current : 'error'))
      }
    })
  }, [userId, today])

  // Load now, then refresh when returning to the app and once a minute.
  useEffect(() => {
    reload()
    const refresh = () => {
      if (document.visibilityState === 'visible') reload()
    }
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('focus', refresh)
    const timer = setInterval(refresh, REFRESH_MS)
    return () => {
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('focus', refresh)
      clearInterval(timer)
    }
  }, [reload])

  function change(date: string, update: (day: Day) => Day, send: () => Promise<unknown>) {
    edits.current++
    setFailed(false)
    setDays((current) => new Map(current).set(date, update(dayOn(current, date))))
    queue.current = queue.current.then(async () => {
      try {
        await send()
      } catch {
        setFailed(true)
        edits.current++
        reload() // Show what is really saved.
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
    addProof: (date, kind, file) =>
      change(
        date,
        (day) => day,
        async () => {
          await api.uploadProof(date, kind, await compressImage(file))
          setDays((current) => {
            const day = dayOn(current, date)
            const proofs = [...new Set([...day.proofs, kind])]
            return new Map(current).set(date, { ...day, proofs })
          })
        },
      ),
    removeProof: (date, kind) =>
      change(
        date,
        (day) => ({ ...day, proofs: day.proofs.filter((p) => p !== kind) }),
        () => api.removeProof(date, kind),
      ),
  }
}

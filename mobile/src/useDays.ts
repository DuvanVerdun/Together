import { useCallback, useMemo, useRef, useState } from 'react'
import { emptyDay, type DayPatch, type LoggedDay, type ProofKind } from '@shared/day'
import { indexDays, type DaysByDate } from '@shared/stats'
import { addWork, type WorkSession } from '@shared/work'
import { api } from './api'
import { useRefresh } from './hooks'
import { compressImage, PROOF_MIME, type Picked } from './image'

/** Predates AccPal, so everything loads and Summary can show all time. */
const FIRST_DAY = '2000-01-01'
const NO_SESSIONS: WorkSession[] = []

export interface DaysApi {
  days: DaysByDate
  state: 'loading' | 'ready' | 'error'
  /** The last change could not be saved. */
  failed: boolean
  /** Grows whenever a screenshot is added or removed. */
  proofVersion: number
  reload: () => void
  save: (date: string, patch: DayPatch) => void
  addProof: (date: string, kind: ProofKind, image: Picked) => void
  removeProof: (date: string, kind: ProofKind) => void
  /** Only for your partner's history: your cheer on one of their days. */
  cheer: (date: string, cheered: boolean) => void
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
  const [proofVersion, setProofVersion] = useState(0)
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

  function change(date: string, apply: (day: LoggedDay) => LoggedDay, send: () => Promise<unknown>) {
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
    proofVersion,
    reload,
    save: (date, patch) =>
      change(
        date,
        (day) => ({ ...day, ...patch }),
        () => api.saveDay(date, patch),
      ),
    addProof: (date, kind, image) =>
      change(
        date,
        (day) => day,
        async () => {
          await api.uploadProof(date, kind, await compressImage(image), PROOF_MIME)
          update(date, (day) => ({ ...day, proofs: [...new Set([...day.proofs, kind])] }))
          setProofVersion((version) => version + 1)
        },
      ),
    removeProof: (date, kind) =>
      change(
        date,
        (day) => ({ ...day, proofs: day.proofs.filter((p) => p !== kind) }),
        async () => {
          await api.removeProof(date, kind)
          setProofVersion((version) => version + 1)
        },
      ),
    cheer: (date, cheered) =>
      change(
        date,
        (day) => ({ ...day, cheered }),
        () => api.cheer(date, cheered),
      ),
  }
}

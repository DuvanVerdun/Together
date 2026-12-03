import { useCallback, useEffect, useRef, useState } from 'react'
import { parseSkills, type Skill } from '../../shared/behavior'
import { api, ApiError } from '../api'
import { useRefresh } from '../hooks'

/** Edits are sent together once you pause, so typing never hits the server per key. */
const SAVE_DELAY_MS = 600

export interface BehaviorApi {
  skills: Skill[]
  state: 'loading' | 'ready' | 'error'
  /** The last save did not go through; the next edit tries again. */
  failed: boolean
  reload: () => void
  /** Show and save a new tree. Only for your own. */
  change: (next: Skill[]) => void
}

/**
 * One person's tree of skills. Yours is saved as you edit (newest save wins); your
 * partner's is only ever read, and refreshes while the screen is open.
 *
 * `starter` is what a person sees before saving anything for the first time. It is only
 * shown, never stored for them: it is saved with their first edit. Your partner sees it too
 * until she makes her own.
 */
export function useBehavior(userId: string, editable: boolean, starter: () => Skill[]): BehaviorApi {
  const [skills, setSkills] = useState<Skill[]>([])
  const [state, setState] = useState<BehaviorApi['state']>('loading')
  const [failed, setFailed] = useState(false)

  const latest = useRef<Skill[]>(skills)
  /** The time of the newest save we know about. */
  const stamp = useRef(0)
  /** There are edits the server has not got yet; never replace them with older data. */
  const dirty = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const queue = useRef(Promise.resolve())
  const starterRef = useRef(starter)
  starterRef.current = starter

  const adopt = useCallback((next: Skill[], savedAt: number) => {
    latest.current = next
    stamp.current = savedAt
    setSkills(next)
  }, [])

  const reload = useCallback(() => {
    queue.current = queue.current.then(async () => {
      if (dirty.current) return
      try {
        const stored = await api.behavior(userId)
        // Something was typed while this was loading: keep that.
        if (dirty.current) return
        if (stored.data) {
          if (stored.savedAt !== stamp.current) adopt(parseSkills(stored.data), stored.savedAt)
        } else if (stamp.current === 0 && latest.current.length === 0) {
          adopt(starterRef.current(), 0)
        }
        setState('ready')
      } catch {
        setState((current) => (current === 'ready' ? current : 'error'))
      }
    })
  }, [userId, editable, adopt])

  useRefresh(reload)

  const flush = useCallback(async () => {
    if (!dirty.current) return
    const data = latest.current
    const at = Math.max(Date.now(), stamp.current + 1)
    try {
      await api.saveBehavior(data, at)
      stamp.current = at
      setFailed(false)
      if (latest.current === data) dirty.current = false
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 409) {
        // Another device saved a newer tree: show it instead.
        dirty.current = false
        const stored = await api.behavior(userId).catch(() => null)
        if (stored?.data) adopt(parseSkills(stored.data), stored.savedAt)
      } else {
        setFailed(true)
      }
    }
  }, [userId, adopt])

  const saveNow = useCallback(() => {
    clearTimeout(timer.current)
    queue.current = queue.current.then(flush)
  }, [flush])

  // Leaving the screen, switching person or hiding the app saves what is waiting.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') saveNow()
    }
    document.addEventListener('visibilitychange', onHide)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      saveNow()
    }
  }, [saveNow])

  return {
    skills,
    state,
    failed,
    reload,
    change: (next) => {
      if (!editable) return
      latest.current = next
      dirty.current = true
      setSkills(next)
      clearTimeout(timer.current)
      timer.current = setTimeout(saveNow, SAVE_DELAY_MS)
    },
  }
}

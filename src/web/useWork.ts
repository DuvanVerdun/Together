import { useCallback, useEffect, useRef, useState } from 'react'
import type { WorkLinks } from '../shared/work'
import { api } from './api'
import { useRefresh } from './hooks'

export interface WorkApi {
  /** Undefined until the first answer arrives. */
  links: WorkLinks | undefined
  /** Fails if ExecutionOS refuses the key or does not answer. */
  link: (key: string) => Promise<void>
  unlink: () => Promise<void>
}

/** Both people's ExecutionOS time: the saved copy shows at once, then it is refreshed. */
export function useWork(): WorkApi {
  const [links, setLinks] = useState<WorkLinks>()
  const refreshing = useRef(false)
  const changes = useRef(0)

  useEffect(() => {
    api.work().then(
      // Never replaces a fresher answer.
      (saved) => setLinks((current) => current ?? saved),
      () => {},
    )
  }, [])

  const refresh = useCallback(async () => {
    if (refreshing.current) return
    refreshing.current = true
    const changesBefore = changes.current
    try {
      const fresh = await api.syncWork()
      // Skip stale data if you linked or unlinked while it was loading.
      if (changesBefore === changes.current) setLinks(fresh)
    } catch {
      // The last copy stays on screen and the next refresh tries again.
    } finally {
      refreshing.current = false
    }
  }, [])
  useRefresh(refresh)

  async function change(request: Promise<WorkLinks>) {
    const next = await request
    changes.current++
    setLinks(next)
  }

  return {
    links,
    link: (key) => change(api.linkWork(key)),
    unlink: () => change(api.unlinkWork()),
  }
}

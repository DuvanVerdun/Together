import { useCallback, useEffect, useRef, useState } from 'react'
import type { WorkLinks } from '../shared/work'
import { useRefresh, type Platform } from './platform'

export interface WorkApi {
  /** Undefined until the first answer arrives. */
  links: WorkLinks | undefined
  /** The last refresh failed, so the time may be old. */
  stale: boolean
  /** Fails if ExecutionOS refuses the key or does not answer. */
  link: (key: string) => Promise<void>
  unlink: () => Promise<void>
}

/**
 * Both people's ExecutionOS time: the saved copy shows at once, then it is refreshed. A failed
 * refresh keeps the last copy until the next one.
 */
export function useWork(platform: Platform): WorkApi {
  const { api } = platform
  const [links, setLinks] = useState<WorkLinks>()
  const [stale, setStale] = useState(false)
  const refreshing = useRef(false)
  const changes = useRef(0)

  useEffect(() => {
    api.work().then(
      (saved) => setLinks((current) => current ?? saved),
      () => {}, // The refresh below fails too, and says so.
    )
  }, [api])

  const refresh = useCallback(() => {
    if (refreshing.current) return
    refreshing.current = true
    const changesBefore = changes.current
    void api
      .syncWork()
      .then(
        (fresh) => {
          if (changesBefore === changes.current) setLinks(fresh)
          setStale(false)
        },
        () => setStale(true),
      )
      .finally(() => {
        refreshing.current = false
      })
  }, [api])
  useRefresh(platform, refresh)

  async function change(request: Promise<WorkLinks>) {
    const next = await request
    changes.current++
    setLinks(next)
  }

  return {
    links,
    stale,
    link: (key) => change(api.linkWork(key)),
    unlink: () => change(api.unlinkWork()),
  }
}

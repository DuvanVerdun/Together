import { useState } from 'react'
import type { Session } from './api'
import type { Platform } from './platform'
import { useDays } from './useDays'
import { useWork } from './useWork'

/** Both people's days and work time, plus who and which day you are looking at. */
export function useHistories(platform: Platform, { me, partner }: Session, today: string) {
  const [viewing, setViewing] = useState(me.id)
  /** `null` follows today, even when the day changes. */
  const [picked, setPicked] = useState<string | null>(null)

  const work = useWork(platform)
  const mine = useDays(platform, me.id, today, work.links?.[me.id]?.sessions)
  const theirs = useDays(platform, partner.id, today, work.links?.[partner.id]?.sessions)
  /** Your partner's days can't be changed. */
  const readOnly = viewing === partner.id

  const shown = readOnly ? theirs : mine

  /** What to tell them, as a text of the dictionary. A screen that never loaded says it itself. */
  let problem: 'saveError' | 'stale' | null = null
  if (mine.failed || theirs.failed) problem = 'saveError'
  else if (shown.state === 'ready' && (shown.stale || work.stale)) problem = 'stale'

  return {
    work,
    mine,
    theirs,
    viewing,
    setViewing,
    readOnly,
    owner: readOnly ? partner : me,
    shown,
    other: readOnly ? mine : theirs,
    problem,
    date: picked ?? today,
    setDate: (date: string) => setPicked(date === today ? null : date),
  }
}

import { markCelebrated, recentPerfectDays } from '@shared/celebrated'
import type { DaysByDate } from '@shared/stats'
import { useCallback, useEffect, useState } from 'react'
import { storage } from '../storage'

/**
 * Starts a celebration when your today or yesterday (days often end after midnight)
 * first shows all habits done. Each date is celebrated once on each device.
 */
export function useCelebration(userId: string, days: DaysByDate, today: string) {
  const [celebrating, setCelebrating] = useState(false)
  const perfect = recentPerfectDays(days, today).join()

  useEffect(() => {
    if (!perfect) return
    let cancelled = false
    const key = `together.celebrated.${userId}`
    void storage.get(key).then(async (saved) => {
      const next = markCelebrated(saved, perfect.split(','))
      if (cancelled || next === null) return
      await storage.set(key, next)
      setCelebrating(true)
    })
    return () => {
      cancelled = true
    }
  }, [userId, perfect])

  const finish = useCallback(() => setCelebrating(false), [])
  return { celebrating, finish }
}

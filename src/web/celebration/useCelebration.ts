import { useCallback, useEffect, useState } from 'react'
import { markCelebrated, recentPerfectDays } from '../../shared/celebrated'
import type { DaysByDate } from '../../shared/stats'

/**
 * Starts a celebration when your today or yesterday (days often end after midnight)
 * first shows all habits done. Each date is celebrated once on each device.
 */
export function useCelebration(userId: string, days: DaysByDate, today: string) {
  const [celebrating, setCelebrating] = useState(false)
  const perfect = recentPerfectDays(days, today).join()

  useEffect(() => {
    if (!perfect) return
    const key = `together.celebrated.${userId}`
    const next = markCelebrated(localStorage.getItem(key), perfect.split(','))
    if (next === null) return
    localStorage.setItem(key, next)
    setCelebrating(true)
  }, [userId, perfect])

  const finish = useCallback(() => setCelebrating(false), [])
  return { celebrating, finish }
}

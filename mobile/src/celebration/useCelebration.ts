import { useCallback, useEffect, useState } from 'react'
import { addDays } from '@shared/dates'
import { dayOn, isPerfect, type DaysByDate } from '@shared/stats'
import { storage } from '../storage'

/**
 * Starts a celebration when your today or yesterday (days often end after midnight)
 * first shows all habits done. Each date is celebrated once on each device.
 */
export function useCelebration(userId: string, days: DaysByDate, today: string) {
  const [celebrating, setCelebrating] = useState(false)
  const complete = [addDays(today, -1), today]
    .filter((date) => isPerfect(dayOn(days, date)))
    .join()

  useEffect(() => {
    if (!complete) return
    let cancelled = false
    const key = `together.celebrated.${userId}`
    storage.get(key).then(async (saved) => {
      const seen: string[] = JSON.parse(saved ?? '[]')
      const fresh = complete.split(',').filter((date) => date && !seen.includes(date))
      if (cancelled || fresh.length === 0) return
      await storage.set(key, JSON.stringify([...seen, ...fresh].slice(-2)))
      setCelebrating(true)
    })
    return () => {
      cancelled = true
    }
  }, [userId, complete])

  const finish = useCallback(() => setCelebrating(false), [])
  return { celebrating, finish }
}

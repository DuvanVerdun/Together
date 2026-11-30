import { useCallback, useEffect, useState } from 'react'
import { addDays } from '../../shared/dates'
import { dayOn, isPerfect, type DaysByDate } from '../../shared/stats'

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
    const key = `accpal.celebrated.${userId}`
    const seen: string[] = JSON.parse(localStorage.getItem(key) ?? '[]')
    const fresh = complete.split(',').filter((date) => date && !seen.includes(date))
    if (fresh.length === 0) return
    // Only those two dates are ever asked about.
    localStorage.setItem(key, JSON.stringify([...seen, ...fresh].slice(-2)))
    setCelebrating(true)
  }, [userId, complete])

  const finish = useCallback(() => setCelebrating(false), [])
  return { celebrating, finish }
}

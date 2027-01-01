import {
  minutesSat,
  readCountdown,
  secondsLeft,
  startCountdown,
  type Countdown,
} from '@shared/timer'
import { useCallback, useEffect, useState } from 'react'
import { cancelBell, scheduleBell } from './notifications'
import { storage } from './storage'

export interface Meditation {
  countdown: Countdown | null
  secondsLeft: number
  start: (date: string, minutes: number) => void
  /** Stops early and keeps the whole minutes already sat. */
  stop: () => void
}

/**
 * The meditation countdown. The bell is a scheduled notification, so it rings with the screen
 * off. `onSat` receives the minutes to add, once `ready` says the history has loaded.
 */
export function useMeditation(
  userId: string,
  ready: boolean,
  title: string,
  onSat: (date: string, minutes: number) => void,
): Meditation {
  const key = `together.meditation.${userId}`
  const [countdown, setCountdown] = useState<Countdown | null>(null)
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    void storage
      .get(key)
      .then((saved) => setCountdown((current) => current ?? readCountdown(saved)))
  }, [key])

  const clear = useCallback(() => {
    void storage.set(key, '')
    setCountdown(null)
  }, [key])

  useEffect(() => {
    if (!countdown) return
    setNow(Date.now())
    const timer = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(timer)
  }, [countdown])

  useEffect(() => {
    if (!countdown || !ready || now < countdown.endsAt) return
    clear()
    onSat(countdown.date, minutesSat(countdown, now))
  })

  return {
    countdown,
    secondsLeft: countdown ? secondsLeft(countdown, now) : 0,
    start(date, minutes) {
      const next = startCountdown(date, minutes, Date.now())
      void storage.set(key, JSON.stringify(next))
      setNow(next.startedAt)
      setCountdown(next)
      scheduleBell(next.endsAt, title)
    },
    stop() {
      if (!countdown) return
      const minutes = minutesSat(countdown, Date.now())
      cancelBell()
      clear()
      if (minutes > 0) onSat(countdown.date, minutes)
    },
  }
}

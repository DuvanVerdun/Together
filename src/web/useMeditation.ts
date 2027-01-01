import { useCallback, useEffect, useRef, useState } from 'react'
import bell from '../shared/sounds/bell.wav'
import {
  minutesSat,
  readCountdown,
  secondsLeft,
  startCountdown,
  type Countdown,
} from '../shared/timer'

/** A countdown found this long after its end is logged without ringing. */
const TOO_LATE_MS = 10_000

export interface Meditation {
  countdown: Countdown | null
  secondsLeft: number
  start: (date: string, minutes: number) => void
  /** Stops early and keeps the whole minutes already sat. */
  stop: () => void
}

/**
 * The meditation countdown. It lives above the screens, so it keeps going while you look around.
 * `onSat` receives the minutes to add, once `ready` says the history has loaded.
 */
export function useMeditation(
  userId: string,
  ready: boolean,
  onSat: (date: string, minutes: number) => void,
): Meditation {
  const key = `together.meditation.${userId}`
  const [countdown, setCountdown] = useState(() => readCountdown(localStorage.getItem(key)))
  const [now, setNow] = useState(Date.now)
  const sound = useRef<HTMLAudioElement>(null)
  const audio = () => (sound.current ??= new Audio(bell))

  const clear = useCallback(() => {
    localStorage.removeItem(key)
    setCountdown(null)
  }, [key])

  useEffect(() => {
    if (!countdown) return
    const timer = setInterval(() => setNow(Date.now()), 500)
    let lock: { release: () => Promise<void> } | undefined
    let over = false
    const stayAwake = () => {
      if (document.visibilityState !== 'visible') return
      navigator.wakeLock?.request('screen').then(
        (held) => (over ? void held.release() : (lock = held)),
        () => {},
      )
    }
    stayAwake()
    document.addEventListener('visibilitychange', stayAwake)
    return () => {
      over = true
      clearInterval(timer)
      document.removeEventListener('visibilitychange', stayAwake)
      lock?.release().catch(() => {})
    }
  }, [countdown])

  useEffect(() => {
    if (!countdown || !ready || now < countdown.endsAt) return
    clear()
    if (now - countdown.endsAt < TOO_LATE_MS)
      audio()
        .play()
        ?.catch(() => {})
    onSat(countdown.date, minutesSat(countdown, now))
  })

  return {
    countdown,
    secondsLeft: countdown ? secondsLeft(countdown, now) : 0,
    start(date, minutes) {
      const next = startCountdown(date, minutes, Date.now())
      localStorage.setItem(key, JSON.stringify(next))
      setNow(next.startedAt)
      setCountdown(next)
      const player = audio()
      player.muted = true
      player.play()?.then(
        () => {
          player.pause()
          player.currentTime = 0
          player.muted = false
        },
        () => (player.muted = false),
      )
    },
    stop() {
      if (!countdown) return
      const minutes = minutesSat(countdown, Date.now())
      clear()
      if (minutes > 0) onSat(countdown.date, minutes)
    },
  }
}

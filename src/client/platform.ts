import { useEffect, useState } from 'react'
import { toISODate } from '../shared/dates'
import type { Api } from './api'

/** What the shared hooks need from a browser or a phone. */
export interface Platform {
  api: Api
  isOpen: () => boolean
  /** Calls back each time someone returns to the app. Gives the function that stops it. */
  onReturn: (callback: () => void) => () => void
}

const CHECK_DATE_MS = 30_000
const REFRESH_MS = 60_000

/** Today's date, kept correct if the app stays open past midnight. */
export function useToday({ onReturn }: Platform): string {
  const [today, setToday] = useState(() => toISODate(new Date()))
  useEffect(() => {
    const check = () => setToday(toISODate(new Date()))
    const timer = setInterval(check, CHECK_DATE_MS)
    const stop = onReturn(check)
    return () => {
      clearInterval(timer)
      stop()
    }
  }, [onReturn])
  return today
}

/** Runs now, when you come back to the app, and once a minute while it is open. */
export function useRefresh({ isOpen, onReturn }: Platform, refresh: () => void) {
  useEffect(() => {
    refresh()
    const stop = onReturn(refresh)
    const timer = setInterval(() => {
      if (isOpen()) refresh()
    }, REFRESH_MS)
    return () => {
      stop()
      clearInterval(timer)
    }
  }, [isOpen, onReturn, refresh])
}

import { z } from 'zod'
import { readJson } from './json'

/** A meditation countdown, as saved on the device so it survives leaving the app. */
const countdownSchema = z
  .object({
    /** The day the minutes will be added to. */
    date: z.string(),
    startedAt: z.number(),
    endsAt: z.number(),
  })
  .refine(({ startedAt, endsAt }) => endsAt > startedAt)
export type Countdown = z.infer<typeof countdownSchema>

export function startCountdown(date: string, minutes: number, now: number): Countdown {
  return { date, startedAt: now, endsAt: now + minutes * 60_000 }
}

export function secondsLeft({ endsAt }: Countdown, now: number): number {
  return Math.max(0, Math.ceil((endsAt - now) / 1000))
}

/** Whole minutes already sat, never more than were set. */
export function minutesSat({ startedAt, endsAt }: Countdown, now: number): number {
  return Math.max(0, Math.floor((Math.min(now, endsAt) - startedAt) / 60_000))
}

/** "9:05", or "1:00:00" from an hour on. */
export function formatCountdown(seconds: number): string {
  const two = (value: number) => String(value).padStart(2, '0')
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor(seconds / 60) % 60
  const rest = two(seconds % 60)
  return hours ? `${hours}:${two(minutes)}:${rest}` : `${minutes}:${rest}`
}

export function readCountdown(saved: string | null): Countdown | null {
  return readJson(saved, countdownSchema)
}

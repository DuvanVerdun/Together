export const MINUTES_PER_DAY = 24 * 60

/** 80 -> "1h 20m" */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m}m`
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}

/**
 * Understands what people actually type: "80", "45m", "4h", "1h 20m", "1h20",
 * "1:20", "1.5h", "1,5 h". A bare number means minutes. Returns null if unclear.
 */
export function parseDuration(text: string): number | null {
  const input = text.trim().toLowerCase().replace(',', '.')
  let minutes: number | null = null
  let match: RegExpMatchArray | null

  if (/^\d+$/.test(input)) {
    minutes = Number(input)
  } else if ((match = input.match(/^(\d{1,2}):([0-5]\d)$/))) {
    minutes = Number(match[1]) * 60 + Number(match[2])
  } else if ((match = input.match(/^(\d+(?:\.\d+)?)\s*h(?:\s*(\d+)\s*(?:m|min)?)?$/))) {
    minutes = Math.round(Number(match[1]) * 60) + Number(match[2] ?? 0)
  } else if ((match = input.match(/^(\d+)\s*(?:m|min)$/))) {
    minutes = Number(match[1])
  }

  return minutes === null || minutes > MINUTES_PER_DAY ? null : minutes
}

/** "08:42" -> 522 */
export function clockToMinutes(clock: string): number {
  const [h = 0, m = 0] = clock.split(':').map(Number)
  return h * 60 + m
}

export function minutesToClock(minutes: number): string {
  const wrapped = ((minutes % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY
  const h = String(Math.floor(wrapped / 60)).padStart(2, '0')
  const m = String(wrapped % 60).padStart(2, '0')
  return `${h}:${m}`
}

/** Time between falling asleep and waking up, crossing midnight if needed. */
export function sleepMinutes(start: string, end: string): number {
  return (clockToMinutes(end) - clockToMinutes(start) + MINUTES_PER_DAY) % MINUTES_PER_DAY
}

/**
 * Average of clock times. Times are measured from noon so that 23:00 and 01:00
 * average to midnight instead of noon.
 */
export function averageClock(clocks: string[]): string | null {
  if (clocks.length === 0) return null
  const noon = MINUTES_PER_DAY / 2
  const total = clocks.reduce(
    (sum, clock) => sum + ((clockToMinutes(clock) - noon + MINUTES_PER_DAY) % MINUTES_PER_DAY),
    0,
  )
  return minutesToClock(Math.round(total / clocks.length) + noon)
}

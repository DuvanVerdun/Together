// Dates are plain "YYYY-MM-DD" strings in the user's local calendar.

export function toISODate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

// Math is done in UTC so daylight-saving changes can never skip or repeat a day.
export function addDays(iso: string, amount: number): string {
  const date = new Date(`${iso}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + amount)
  return date.toISOString().slice(0, 10)
}

export function isISODate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}

/** 0 on a Monday, 6 on a Sunday. */
export function daysSinceMonday(iso: string): number {
  return (new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7
}

/** How many days go from `start` to `end`, counting both. */
export function countDays(start: string, end: string): number {
  // Both parse as UTC midnight, so the difference is always whole days.
  return (Date.parse(end) - Date.parse(start)) / 86_400_000 + 1
}

/** The `count` days ending on `end`, oldest first. */
export function lastDays(end: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => addDays(end, i - count + 1))
}

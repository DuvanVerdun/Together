import type { D1Database } from '@cloudflare/workers-types'
import type { LoggedDay, MealRating, ProofKind } from '../shared/day'

interface DayRow {
  date: string
  sleep_start: string | null
  sleep_end: string | null
  breakfast: MealRating | null
  lunch: MealRating | null
  dinner: MealRating | null
  morning_snack: 'good' | 'bad' | null
  snack: 'good' | 'bad' | null
  activity: number
  activity_note: string
  meditation_min: number
  plan: string
  plan_done: number
  cheered: number
  gratitude: string
  wins: string
}

/** Never throws: a damaged list reads as empty rather than hiding the whole day. */
function readEntries(json: string | null | undefined): string[] {
  try {
    const list: unknown = JSON.parse(json ?? '[]')
    return Array.isArray(list) ? list.filter((item): item is string => typeof item === 'string') : []
  } catch {
    return []
  }
}

function toDay(row: DayRow, proofs: ProofKind[]): LoggedDay {
  return {
    date: row.date,
    sleep: row.sleep_start && row.sleep_end ? { start: row.sleep_start, end: row.sleep_end } : null,
    meals: { breakfast: row.breakfast, lunch: row.lunch, dinner: row.dinner },
    snacks: { morningSnack: row.morning_snack, snack: row.snack },
    activity: row.activity === 1,
    activityNote: row.activity_note,
    meditationMin: row.meditation_min,
    plan: row.plan,
    planDone: row.plan_done === 1 && row.plan !== '',
    gratitude: readEntries(row.gratitude),
    wins: readEntries(row.wins),
    proofs,
    cheered: row.cheered === 1,
  }
}

export async function listDays(db: D1Database, userId: string, from: string, to: string) {
  const range = 'user_id = ? AND date BETWEEN ? AND ?'
  const [days, proofs] = await Promise.all([
    db.prepare(`SELECT * FROM days WHERE ${range} ORDER BY date`).bind(userId, from, to).all<DayRow>(),
    db
      .prepare(`SELECT date, kind FROM proofs WHERE ${range}`)
      .bind(userId, from, to)
      .all<{ date: string; kind: ProofKind }>(),
  ])
  return days.results.map((row) =>
    toDay(
      row,
      proofs.results.filter((p) => p.date === row.date).map((p) => p.kind),
    ),
  )
}

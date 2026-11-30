import { useState } from 'react'
import { HABITS, isDone, type Day, type Habit } from '../../shared/day'
import {
  daysRecorded,
  daysSinceFirst,
  lastWeeks,
  streak,
  summarize,
  type DaysByDate,
  type Summary as Stats,
} from '../../shared/stats'
import { formatDuration } from '../../shared/time'
import { formatClock, formatDate } from '../format'
import { Icon } from '../Icon'
import type { Dictionary, Language } from '../i18n'
import { usePrefs } from '../prefs'
import { PlansCard } from './PlansCard'
import './summary.css'

const RANGES = [7, 30, 'all'] as const
type Range = (typeof RANGES)[number]
// All time draws one dot per week, as many as the 30 days have.
const WEEKS = 30

interface Props {
  name: string
  days: DaysByDate
  today: string
}

/** The second screen: how the last week, month or all of it went. */
export function Summary({ name, days, today }: Props) {
  const { t } = usePrefs()
  const [range, setRange] = useState<Range>(7)
  const allTime = range === 'all'
  const stats = summarize(days, today, allTime ? daysRecorded(days, today) : range)

  return (
    <div className="summary">
      <header className="page-header">
        <div>
          <h1>{t.summary}</h1>
          <p>{name}</p>
        </div>
        <div className="segmented" role="group" aria-label={t.range}>
          {RANGES.map((option) => (
            <button key={option} aria-pressed={range === option} onClick={() => setRange(option)}>
              {option === 'all' ? t.allTime : t.days(option)}
            </button>
          ))}
        </div>
      </header>
      <div className="summary-grid">
        <PlansCard days={stats.days} tally={stats.plans} today={today} byMonth={allTime} />
        <HabitList stats={stats} days={days} today={today} allTime={allTime} />
      </div>
    </div>
  )
}

/** The one number that matters for each habit, plus a quieter second line. */
function describe(
  habit: Habit,
  stats: Stats,
  /** The days this habit is measured against. */
  total: number,
  t: Dictionary,
  language: Language,
): [string, string?] {
  const { work, sleep, eat, activity, meditation } = stats
  switch (habit) {
    case 'work':
      return [total ? t.daysOf(work.days, total) : t.noData]
    case 'sleep':
      if (sleep.average === null || !sleep.bedtime || !sleep.wakeTime) return [t.noData]
      return [
        t.onAverage(formatDuration(sleep.average)),
        `${formatClock(sleep.bedtime, language)} → ${formatClock(sleep.wakeTime, language)}`,
      ]
    case 'eat':
      if (eat.goodPercent === null) return [t.noData]
      return [t.healthyShare(eat.goodPercent), t.junkAndSkipped(eat.bad, eat.skipped)]
    case 'activity':
      return [total ? t.daysOf(activity.days, total) : t.noData]
    case 'meditation':
      if (!total) return [t.noData]
      return [t.inTotal(formatDuration(meditation.total)), t.daysOf(meditation.days, total)]
  }
}

interface HabitListProps {
  stats: Stats
  days: DaysByDate
  today: string
  allTime: boolean
}

// One row per habit: its number, a dot for every day or week, and the current streak.
function HabitList({ stats, days, today, allTime }: HabitListProps) {
  const { t, language } = usePrefs()
  const columns = allTime ? lastWeeks(days, today, WEEKS) : stats.days.map((day) => [day])
  const short = (day: Day) => formatDate(day.date, language, { month: 'short', day: 'numeric' })

  return (
    <section className="card" aria-label={t.habitsTitle}>
      <ul className="habits">
        {HABITS.map((habit) => {
          // Over all time, a habit counts from the first day you did it.
          const total = allTime ? daysSinceFirst(stats.days, habit) : stats.dates.length
          const [main, detail] = describe(habit, stats, total, t, language)
          const current = streak(days, habit, today)
          const achieved = stats.days.filter((day) => isDone(day, habit)).length
          return (
            <li key={habit} aria-label={t.habits[habit]}>
              <span className="badge">
                <Icon name={habit} />
              </span>
              <div className="habit-text">
                <h2>{t.habits[habit]}</h2>
                <p>{main}</p>
                {detail && <small>{detail}</small>}
              </div>
              <div className="dots" role="img" aria-label={t.achievedDays(achieved, total)}>
                {columns.map((column) => {
                  const first = column[0]!
                  const done = column.filter((day) => isDone(day, habit)).length
                  return (
                    <span
                      key={first.date}
                      data-on={done > 0}
                      // A week gets brighter the more of its days were done.
                      style={done ? { opacity: 0.35 + (0.65 * done) / column.length } : undefined}
                      title={
                        column.length === 1
                          ? short(first)
                          : `${short(first)} – ${short(column.at(-1)!)}: ${t.achievedDays(done, column.length)}`
                      }
                    />
                  )
                })}
              </div>
              <span
                className="streak"
                data-live={current > 0}
                role="img"
                aria-label={t.streak(current)}
                title={t.streak(current)}
              >
                <Icon name="flame" size={18} />
                {current}
              </span>
            </li>
          )
        })}
      </ul>
      <p className="perfect-count">
        <Icon name="star" size={18} />
        {t.perfectDays(stats.perfectDays)}
      </p>
    </section>
  )
}

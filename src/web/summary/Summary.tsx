import { useState } from 'react'
import { HABITS, isDone, type Habit } from '../../shared/day'
import { streak, summarize, type DaysByDate, type Summary as Stats } from '../../shared/stats'
import { formatDuration } from '../../shared/time'
import { formatClock, formatDate } from '../format'
import { Icon } from '../Icon'
import type { Dictionary, Language } from '../i18n'
import { usePrefs } from '../prefs'
import { WorkChart } from './WorkChart'
import './summary.css'

const RANGES = [7, 30]

interface Props {
  name: string
  days: DaysByDate
  today: string
}

/** The second screen: how the last week or month went. */
export function Summary({ name, days, today }: Props) {
  const { t } = usePrefs()
  const [range, setRange] = useState(7)
  const stats = summarize(days, today, range)

  return (
    <div className="summary">
      <header className="page-header">
        <div>
          <h1>{t.summary}</h1>
          <p>{name}</p>
        </div>
        <div className="segmented" role="group" aria-label={t.range}>
          {RANGES.map((n) => (
            <button key={n} aria-pressed={range === n} onClick={() => setRange(n)}>
              {t.days(n)}
            </button>
          ))}
        </div>
      </header>
      <div className="summary-grid">
        <WorkSection stats={stats} />
        <HabitList stats={stats} days={days} today={today} />
      </div>
    </div>
  )
}

// Work is the priority, so it comes first and biggest.
function WorkSection({ stats }: { stats: Stats }) {
  const { t } = usePrefs()
  const { total, previousTotal, averagePerWorkedDay } = stats.work
  const range = stats.dates.length
  const difference = total - previousTotal
  const sign = difference > 0 ? '+' : '−'

  return (
    <section className="card work-card" aria-label={t.workTime}>
      <h2 className="muted">{t.workTime}</h2>
      <p className="hero-number">{formatDuration(total)}</p>
      <p className="hero-detail">
        {/* Nothing to compare with until there is an earlier period. */}
        {previousTotal > 0 && (
          <span className={difference > 0 ? 'delta-up' : undefined}>
            {difference === 0
              ? t.sameAsBefore(range)
              : t.versusBefore(sign + formatDuration(Math.abs(difference)), range)}
          </span>
        )}
        {total > 0 && <span>{t.perWorkDay(formatDuration(averagePerWorkedDay))}</span>}
      </p>
      <WorkChart days={stats.days} />
    </section>
  )
}

/** The one number that matters for each habit, plus a quieter second line. */
function describe(habit: Habit, stats: Stats, t: Dictionary, language: Language): [string, string?] {
  const range = stats.dates.length
  const { work, sleep, eat, activity, meditation } = stats
  switch (habit) {
    case 'work':
      return [t.daysOf(work.daysWorked, range)]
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
      return [t.daysOf(activity.days, range)]
    case 'meditation':
      return [
        t.inTotal(formatDuration(meditation.total)),
        t.daysOf(meditation.days, range),
      ]
  }
}

// One row per habit: its number, a dot for every day, and the current streak.
function HabitList({ stats, days, today }: { stats: Stats; days: DaysByDate; today: string }) {
  const { t, language } = usePrefs()
  return (
    <section className="card" aria-label={t.habitsTitle}>
      <ul className="habits">
        {HABITS.map((habit) => {
          const [main, detail] = describe(habit, stats, t, language)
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
              <div
                className="dots"
                role="img"
                aria-label={t.achievedDays(achieved, stats.dates.length)}
              >
                {stats.days.map((day) => (
                  <span
                    key={day.date}
                    data-on={isDone(day, habit)}
                    title={formatDate(day.date, language, { month: 'short', day: 'numeric' })}
                  />
                ))}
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

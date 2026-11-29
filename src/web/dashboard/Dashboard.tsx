import { useState } from 'react'
import { HABITS, isDone } from '../../shared/day'
import { streak, summarize, type DaysByDate, type Summary } from '../../shared/stats'
import { formatDuration } from '../../shared/time'
import { formatClock, formatDate } from '../format'
import { HABIT_ICONS } from '../i18n'
import { usePrefs } from '../prefs'
import { WorkChart } from './WorkChart'
import './dashboard.css'

const RANGES = [7, 30]

export function Dashboard({ days, today }: { days: DaysByDate; today: string }) {
  const { t } = usePrefs()
  const [range, setRange] = useState(7)
  const summary = summarize(days, today, range)

  return (
    <div className="dashboard">
      <div className="segmented" role="group" aria-label={t.range}>
        {RANGES.map((n) => (
          <button key={n} aria-pressed={range === n} onClick={() => setRange(n)}>
            {t.days(n)}
          </button>
        ))}
      </div>
      <WorkSection summary={summary} />
      <StreakSection days={days} today={today} />
      <ConsistencySection summary={summary} />
      <Tiles summary={summary} />
    </div>
  )
}

// Work is the priority, so it comes first and biggest.
function WorkSection({ summary }: { summary: Summary }) {
  const { t } = usePrefs()
  const { total, previousTotal, averagePerWorkedDay } = summary.work
  const range = summary.dates.length
  const difference = total - previousTotal
  const comparison =
    difference > 0
      ? t.moreThanBefore(formatDuration(difference), range)
      : difference < 0
        ? t.lessThanBefore(formatDuration(-difference), range)
        : t.sameAsBefore(range)

  return (
    <section className="card" aria-label={t.workTime}>
      <h2>
        {HABIT_ICONS.work} {t.workTime}
      </h2>
      <p className="hero-number">{formatDuration(total)}</p>
      {/* Nothing to compare with until there is an earlier period. */}
      {previousTotal > 0 && (
        <p className={difference > 0 ? 'delta-up' : 'muted'}>{comparison}</p>
      )}
      {total > 0 && <p className="muted">{t.perWorkDay(formatDuration(averagePerWorkedDay))}</p>}
      <WorkChart days={summary.days} />
    </section>
  )
}

function StreakSection({ days, today }: { days: DaysByDate; today: string }) {
  const { t } = usePrefs()
  return (
    <section className="card" aria-label={t.streaks}>
      <h2 className="section-title">{t.streaks}</h2>
      <ul className="streaks">
        {HABITS.map((habit) => {
          const count = streak(days, habit, today)
          return (
            <li key={habit}>
              <span className="streak-icon" aria-hidden>
                {HABIT_ICONS[habit]}
              </span>
              <strong>
                {count > 0 && '🔥'}
                {count}
              </strong>
              <small>{t.habits[habit]}</small>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

// One square per habit per day: a filled board is the reward.
function ConsistencySection({ summary }: { summary: Summary }) {
  const { t, language } = usePrefs()
  return (
    <section className="card" aria-label={t.consistency}>
      <h2 className="section-title">{t.consistency}</h2>
      {HABITS.map((habit) => (
        <div className="grid-row" key={habit}>
          <span title={t.habits[habit]} role="img" aria-label={t.habits[habit]}>
            {HABIT_ICONS[habit]}
          </span>
          <div className="grid-cells">
            {summary.days.map((day) => {
              const done = isDone(day, habit)
              const date = formatDate(day.date, language, { month: 'short', day: 'numeric' })
              return (
                <span
                  key={day.date}
                  data-on={done}
                  title={`${t.habits[habit]} · ${date} · ${done ? t.achieved : t.missed}`}
                />
              )
            })}
          </div>
        </div>
      ))}
      <p className="muted">⭐ {t.perfectDays(summary.perfectDays)}</p>
    </section>
  )
}

function Tiles({ summary }: { summary: Summary }) {
  const { t, language } = usePrefs()
  const { sleep, eat, activity, meditation } = summary

  return (
    <div className="tiles">
      <section className="card tile" aria-label={t.averageSleep}>
        <h2>
          {HABIT_ICONS.sleep} {t.averageSleep}
        </h2>
        <strong>{sleep.average === null ? '—' : formatDuration(sleep.average)}</strong>
        <small>
          {sleep.bedtime && sleep.wakeTime
            ? t.usually(
                formatClock(sleep.bedtime, language),
                formatClock(sleep.wakeTime, language),
              )
            : t.noData}
        </small>
      </section>
      <section className="card tile" aria-label={t.healthyMeals}>
        <h2>
          {HABIT_ICONS.eat} {t.healthyMeals}
        </h2>
        <strong>{eat.goodPercent === null ? '—' : `${eat.goodPercent}%`}</strong>
        <small>
          {eat.goodPercent === null ? t.noData : t.mealCounts(eat.good, eat.bad, eat.skipped)}
        </small>
      </section>
      <section className="card tile" aria-label={t.activeDays}>
        <h2>
          {HABIT_ICONS.activity} {t.activeDays}
        </h2>
        <strong>
          {activity.days}/{summary.dates.length}
        </strong>
      </section>
      <section className="card tile" aria-label={t.meditated}>
        <h2>
          {HABIT_ICONS.meditation} {t.meditated}
        </h2>
        <strong>{formatDuration(meditation.total)}</strong>
        <small>{t.onDays(meditation.days)}</small>
      </section>
    </div>
  )
}

import { HABITS, isDone } from '../../shared/day'
import { consistency, LONG_RUN_DAYS } from '../../shared/insights'
import { TEAM_GOAL, type DaysByDate } from '../../shared/stats'
import { formatDate } from '../format'
import { usePrefs } from '../prefs'
import './summary.css'

interface Props {
  name: string
  days: DaysByDate
  today: string
}

/** One person's consistency at a glance: good days in a row, this week and the last 30 days. */
export function Summary({ name, days, today }: Props) {
  const { t, language } = usePrefs()
  const { goodDays, week, finished, shares } = consistency(days, today)

  return (
    <div className="summary">
      <header className="page-header">
        <div>
          <h1>{t.summary}</h1>
          <p>{name}</p>
        </div>
      </header>

      <section className="card good-days" aria-label={t.insights.goodStreak}>
        <strong>{goodDays.current}</strong>
        <div>
          <h2>{t.insights.goodDaysInARow(goodDays.current)}</h2>
          <p>{t.insights.longest(goodDays.longest)}</p>
          <p>{t.insights.goodRule(TEAM_GOAL)}</p>
        </div>
      </section>

      <section className="card" aria-label={t.habitsTitle}>
        <div className="habit-row habit-heads" aria-hidden>
          <span />
          {week.map(({ date }) => (
            <span key={date} data-today={date === today}>
              {formatDate(date, language, { weekday: 'narrow' })}
            </span>
          ))}
          <span>{t.days(finished || LONG_RUN_DAYS)}</span>
        </div>
        <ul className="habit-rows">
          {HABITS.map((habit) => {
            const share = shares[habit]
            const done = week.filter((day) => isDone(day, habit)).length
            return (
              <li key={habit} className="habit-row" aria-label={t.habits[habit]}>
                <h2>{t.habits[habit]}</h2>
                <div className="week" role="img" aria-label={t.achievedDays(done, week.length)}>
                  {week.map((day) => (
                    <span
                      key={day.date}
                      data-on={isDone(day, habit)}
                      data-today={day.date === today}
                      title={formatDate(day.date, language, { month: 'short', day: 'numeric' })}
                    />
                  ))}
                </div>
                <strong>{share === null ? '—' : `${share}%`}</strong>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}

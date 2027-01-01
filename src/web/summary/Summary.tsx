import { useState } from 'react'
import { formatDate } from '../../client/format'
import { habitRows } from '../../client/summary/overview'
import {
  DOT_WEEKS,
  periodOf,
  RANGES,
  VIEWS,
  type Range,
  type View,
  type ViewProps,
} from '../../client/summary/period'
import { isDone } from '../../shared/day'
import { lastWeeks, type DaysByDate } from '../../shared/stats'
import type { WorkSession } from '../../shared/work'
import { Menu } from '../components/Menu'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import { Consistency } from './Consistency'
import { JournalOverview } from './Journal'
import { PlansCard } from './PlansCard'
import { Rhythm } from './Rhythm'
import { Wins } from './Wins'
import './summary.css'
import './insights.css'

interface Props {
  days: DaysByDate
  partner: DaysByDate
  sessions: WorkSession[]
  today: string
}

/** The third screen: how it went, seen four ways. */
export function Summary({ days, partner, sessions, today }: Props) {
  const { t } = usePrefs()
  const [view, setView] = useState<View>('overview')
  const [range, setRange] = useState<Range>(7)
  const period = periodOf(days, today, range)
  const shared = { days, today, period }
  /** Wins always count everything. */
  const shown = view === 'wins' ? 'all' : range
  const rangeName = (option: Range) => (option === 'all' ? t.allTime : t.days(option))

  return (
    <div className="summary" data-view={view}>
      <div className="summary-bar">
        <nav className="views" aria-label={t.view}>
          {VIEWS.map((option) => (
            <button
              key={option}
              aria-current={view === option ? 'page' : undefined}
              onClick={() => setView(option)}
            >
              {t.views[option]}
            </button>
          ))}
        </nav>
        <Menu
          icon="filter"
          label={`${t.range}: ${rangeName(shown)}`}
          className="round"
          active={shown !== 7}
          disabled={view === 'wins'}
        >
          {(close) =>
            RANGES.map((option) => (
              <button
                key={option}
                className="row"
                aria-pressed={range === option}
                onClick={() => {
                  setRange(option)
                  close()
                }}
              >
                {rangeName(option)}
                {range === option && <Icon name="check" size={18} />}
              </button>
            ))
          }
        </Menu>
      </div>
      {view === 'overview' && (
        <>
          <div className="summary-grid">
            <PlansCard {...shared} />
            <HabitList {...shared} />
          </div>
          <JournalOverview {...shared} />
        </>
      )}
      {view === 'consistency' && <Consistency {...shared} />}
      {view === 'rhythm' && <Rhythm {...shared} sessions={sessions} />}
      {view === 'wins' && <Wins {...shared} partner={partner} />}
    </div>
  )
}

function HabitList({ days, today, period }: ViewProps) {
  const { t, language } = usePrefs()
  const dots = period.allTime ? lastWeeks(days, today, DOT_WEEKS) : period.days

  return (
    <section className="card" aria-label={t.habitsTitle}>
      <ul className="habits slim-scroll">
        {habitRows(days, today, period, t, language).map((row) => {
          const { habit, main, detail, achieved, total } = row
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
                className={period.allTime ? 'dots weeks' : 'dots'}
                role="img"
                aria-label={t.achievedDays(achieved, total)}
              >
                {dots.map((day) => (
                  <span
                    key={day.date}
                    data-on={isDone(day, habit)}
                    title={formatDate(day.date, language, { month: 'short', day: 'numeric' })}
                  />
                ))}
              </div>
              <span
                className="streak"
                data-live={row.streak > 0}
                role="img"
                aria-label={t.streak(row.streak)}
                title={t.streak(row.streak)}
              >
                <Icon name="flame" size={18} />
                {row.streak}
              </span>
            </li>
          )
        })}
      </ul>
      <p className="perfect-count">
        <Icon name="star" size={18} />
        {t.perfectDays(period.stats.perfectDays)}
      </p>
    </section>
  )
}

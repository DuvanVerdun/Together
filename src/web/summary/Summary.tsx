import { useState } from 'react'
import { HABITS, isDone, type Habit } from '../../shared/day'
import {
  daysSinceFirst,
  lastWeeks,
  streak,
  type DaysByDate,
  type Summary as Stats,
} from '../../shared/stats'
import { formatDuration } from '../../shared/time'
import type { WorkSession } from '../../shared/work'
import { formatClock, formatDate } from '../format'
import { Icon } from '../Icon'
import type { Dictionary, Language } from '../i18n'
import { usePrefs } from '../prefs'
import { Menu } from '../components/Menu'
import { Consistency } from './Consistency'
import { JournalOverview } from './Journal'
import { periodOf, type Range } from './period'
import { PlansCard } from './PlansCard'
import { Rhythm } from './Rhythm'
import './summary.css'
import './insights.css'
import { Wins } from './Wins'

const RANGES: Range[] = [7, 30, 'all']
const VIEWS = ['overview', 'consistency', 'rhythm', 'wins'] as const
/** Week columns for all time, as many as the 30 day view has dots. */
const WEEKS = 30

interface Props {
  days: DaysByDate
  partner: DaysByDate
  sessions: WorkSession[]
  today: string
}

/** The third screen: how it went, seen four ways. */
export function Summary({ days, partner, sessions, today }: Props) {
  const { t } = usePrefs()
  const [view, setView] = useState<(typeof VIEWS)[number]>('overview')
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
            <PlansCard
              days={period.days}
              tally={period.stats.plans}
              today={today}
              byMonth={period.allTime}
            />
            <HabitList stats={period.stats} days={days} today={today} allTime={period.allTime} />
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

function HabitList({ stats, days, today, allTime }: HabitListProps) {
  const { t, language } = usePrefs()
  const dots = allTime ? lastWeeks(days, today, WEEKS) : stats.days

  return (
    <section className="card" aria-label={t.habitsTitle}>
      <ul className="habits slim-scroll">
        {HABITS.map((habit) => {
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
              <div
                className={allTime ? 'dots weeks' : 'dots'}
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

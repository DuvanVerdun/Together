// Switches between the two of you, and is also the at-a-glance accountability check.
import { Fragment } from 'react'
import { doneCount, HABITS, type PublicUser } from '../../shared/day'
import {
  dayOn,
  isTeamDay,
  recentHabits,
  TEAM_GOAL,
  teamStreak,
  type DaysByDate,
} from '../../shared/stats'
import { formatDuration } from '../../shared/time'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import type { DaysApi } from '../useDays'

const RADIUS = 18
const LENGTH = 2 * Math.PI * RADIUS

/**
 * An initial inside a ring that fills as the day's habits get done. A full ring turns
 * into a star.
 */
function Ring({ initial, progress }: { initial: string; progress: number }) {
  const complete = progress === 1
  return (
    <span className="ring" data-complete={complete} aria-hidden>
      <svg viewBox="0 0 40 40" width="40" height="40">
        <circle cx="20" cy="20" r={RADIUS} />
        <circle
          className="ring-value"
          data-empty={progress === 0}
          cx="20"
          cy="20"
          r={RADIUS}
          strokeDasharray={`${progress * LENGTH} ${LENGTH}`}
        />
      </svg>
      {complete ? <Icon name="star" /> : initial}
    </span>
  )
}

/** Days in a row you both did enough. It lights up once today counts. */
function TeamFlame({ days, today }: { days: [DaysByDate, DaysByDate]; today: string }) {
  const { t } = usePrefs()
  const count = teamStreak(...days, today)
  return (
    <span
      className="team"
      data-lit={isTeamDay(...days, today)}
      role="img"
      aria-label={t.teamStreak(count)}
      title={t.teamRule(TEAM_GOAL)}
    >
      <Icon name="flame" />
      {count}
      <small>{t.together}</small>
    </span>
  )
}

type Person = { user: PublicUser; history: DaysApi }

interface Props {
  people: [Person, Person]
  selected: string
  /** The day the rings show. */
  date: string
  today: string
  onSelect: (userId: string) => void
}

export function People({ people, selected, date, today, onSelect }: Props) {
  const { t } = usePrefs()
  const [first, second] = people
  // Nothing is compared until both histories have arrived. A tie leaves the crown unworn.
  const ready = people.every(({ history }) => history.state === 'ready')
  const scores = people.map(({ history }) => recentHabits(history.days, today))
  return (
    <div className="people" role="group" aria-label={t.person}>
      {people.map(({ user, history }, index) => {
        const day = dayOn(history.days, date)
        const done = doneCount(day)
        const crowned = ready && scores[index]! > scores[1 - index]!
        return (
          <Fragment key={user.id}>
            {index === 1 && (
              <TeamFlame days={[first.history.days, second.history.days]} today={today} />
            )}
            <button aria-pressed={user.id === selected} onClick={() => onSelect(user.id)}>
              <span className="portrait">
                <Ring initial={user.name.charAt(0).toUpperCase()} progress={done / HABITS.length} />
                {crowned && (
                  <span className="crown" role="img" aria-label={t.crown} title={t.crown}>
                    <Icon name="crown" size={18} />
                  </span>
                )}
              </span>
              <span className="people-text">
                <strong>{user.name}</strong>
                <small>
                  {history.state === 'ready'
                    ? `${done}/${HABITS.length} · ${formatDuration(day.workMin)}`
                    : '…'}
                </small>
              </span>
            </button>
          </Fragment>
        )
      })}
    </div>
  )
}

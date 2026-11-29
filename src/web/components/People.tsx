// Switches between the two of you, and is also the at-a-glance accountability check.
import { doneCount, HABITS, type PublicUser } from '../../shared/day'
import { dayOn } from '../../shared/stats'
import { formatDuration } from '../../shared/time'
import { usePrefs } from '../prefs'
import type { DaysApi } from '../useDays'

const RADIUS = 18
const LENGTH = 2 * Math.PI * RADIUS

/** An initial inside a ring that fills as the day's habits get done. */
function Ring({ initial, progress }: { initial: string; progress: number }) {
  return (
    <span className="ring" aria-hidden>
      <svg viewBox="0 0 40 40" width="40" height="40">
        <circle cx="20" cy="20" r={RADIUS} />
        {progress > 0 && (
          <circle
            className="ring-value"
            cx="20"
            cy="20"
            r={RADIUS}
            strokeDasharray={`${progress * LENGTH} ${LENGTH}`}
          />
        )}
      </svg>
      {initial}
    </span>
  )
}

interface Props {
  people: { user: PublicUser; history: DaysApi }[]
  selected: string
  date: string
  onSelect: (userId: string) => void
}

export function People({ people, selected, date, onSelect }: Props) {
  const { t } = usePrefs()
  return (
    <div className="people" role="group" aria-label={t.person}>
      {people.map(({ user, history }) => {
        const day = dayOn(history.days, date)
        const done = doneCount(day)
        return (
          <button key={user.id} aria-pressed={user.id === selected} onClick={() => onSelect(user.id)}>
            <Ring initial={user.name.charAt(0).toUpperCase()} progress={done / HABITS.length} />
            <span className="people-text">
              <strong>{user.name}</strong>
              <small>
                {history.state === 'ready'
                  ? `${done}/${HABITS.length} · ${formatDuration(day.workMin)}`
                  : '…'}
              </small>
            </span>
          </button>
        )
      })}
    </div>
  )
}

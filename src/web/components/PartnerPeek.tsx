// A glance at your pal's day, right where you log yours.
import { doneCount, HABITS, isDone, type PublicUser } from '../../shared/day'
import { dayOn, type DaysByDate } from '../../shared/stats'
import { formatDuration } from '../../shared/time'
import { HABIT_ICONS } from '../i18n'
import { usePrefs } from '../prefs'

interface Props {
  partner: PublicUser
  days: DaysByDate
  date: string
  onOpen: () => void
}

export function PartnerPeek({ partner, days, date, onOpen }: Props) {
  const { t } = usePrefs()
  const day = dayOn(days, date)
  return (
    <button className="peek" onClick={onOpen} aria-label={`${t.open}: ${partner.name}`}>
      <span>
        <strong>{partner.name}</strong>
        <br />
        <small className="muted">
          {t.progress(doneCount(day), HABITS.length)} · {HABIT_ICONS.work}{' '}
          {formatDuration(day.workMin)}
        </small>
      </span>
      <span className="peek-habits">
        {HABITS.map((habit) => (
          <span
            key={habit}
            data-on={isDone(day, habit)}
            role="img"
            aria-label={`${t.habits[habit]}: ${isDone(day, habit) ? t.achieved : t.missed}`}
          >
            {HABIT_ICONS[habit]}
          </span>
        ))}
      </span>
    </button>
  )
}

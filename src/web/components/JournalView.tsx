import { addDays } from '../../shared/dates'
import type { Journal, PublicUser } from '../../shared/day'
import { JOURNALS } from '../../shared/day'
import { dayOn } from '../../shared/stats'
import { JournalCard } from '../cards/JournalCard'
import { formatDate } from '../format'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import type { DaysApi } from '../useDays'

interface Props {
  owner: PublicUser
  history: DaysApi
  /** Looking at your partner. */
  readOnly: boolean
  date: string
  today: string
  onDateChange: (date: string) => void
}

/** One day's two lists. Only today can be written: every other day is read only. */
export function JournalView({ owner, history, readOnly, date, today, onDateChange }: Props) {
  const { t, language } = usePrefs()
  const day = dayOn(history.days, date)
  const past = date < today
  const relative = date === today ? t.today : date === addDays(today, -1) ? t.yesterday : null
  const subtitle = [
    relative,
    formatDate(date, language, { weekday: relative ? undefined : 'long', month: 'long', day: 'numeric' }),
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <div className="day journal-day">
      <header className="page-header">
        <div>
          <h1>
            <button onClick={() => onDateChange(today)}>{t.journal}</button>
          </h1>
          <p>
            {subtitle}
            {(readOnly || past) && ` · ${t.readOnly}`}
          </p>
        </div>
        <div className="stepper">
          <button
            className="ghost-icon"
            aria-label={t.previousDay}
            onClick={() => onDateChange(addDays(date, -1))}
          >
            <Icon name="left" />
          </button>
          <button
            className="ghost-icon"
            aria-label={t.nextDay}
            disabled={date >= today}
            onClick={() => onDateChange(addDays(date, 1))}
          >
            <Icon name="right" />
          </button>
        </div>
      </header>

      <div className="cards" key={`${owner.id}-${date}`}>
        {JOURNALS.map((kind: Journal) => (
          <JournalCard
            key={kind}
            kind={kind}
            entries={day[kind]}
            readOnly={readOnly || past}
            past={past}
            onChange={(entries) => history.save(date, { [kind]: entries })}
          />
        ))}
      </div>
    </div>
  )
}

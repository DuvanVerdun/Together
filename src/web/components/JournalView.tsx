import { addDays } from '../../shared/dates'
import type { Journal, PublicUser } from '../../shared/day'
import { JOURNALS } from '../../shared/day'
import { dayOn } from '../../shared/stats'
import { JournalCard } from '../cards/JournalCard'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import type { DaysApi } from '../useDays'
import { DateTitle } from './DateTitle'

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
  const { t } = usePrefs()
  const day = dayOn(history.days, date)
  const past = date < today

  return (
    <div className="day journal-day">
      <header className="page-header">
        <div>
          <DateTitle date={date} onPress={() => onDateChange(today)} />
          {(readOnly || past) && <p>{t.readOnly}</p>}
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

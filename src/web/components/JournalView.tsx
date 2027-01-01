import type { DaysApi } from '../../client/useDays'
import { JOURNALS, type PublicUser } from '../../shared/day'
import { dayOn } from '../../shared/stats'
import { JournalCard } from '../cards/JournalCard'
import { usePrefs } from '../prefs'
import { DayHeader } from './DayHeader'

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
      <DayHeader date={date} today={today} onDateChange={onDateChange}>
        {(readOnly || past) && <p>{t.readOnly}</p>}
      </DayHeader>

      <div className="cards" key={`${owner.id}-${date}`}>
        {JOURNALS.map((kind) => (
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

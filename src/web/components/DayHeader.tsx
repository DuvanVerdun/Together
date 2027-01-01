import type { ReactNode } from 'react'
import { addDays } from '../../shared/dates'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import { DateTitle } from './DateTitle'

interface Props {
  date: string
  today: string
  onDateChange: (date: string) => void
  /** Under the date. */
  children: ReactNode
}

/** The day you are looking at, with arrows to the days around it. */
export function DayHeader({ date, today, onDateChange, children }: Props) {
  const { t } = usePrefs()
  return (
    <header className="page-header">
      <div>
        <DateTitle date={date} onPress={() => onDateChange(today)} />
        {children}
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
  )
}

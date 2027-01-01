import { formatDate } from '../../client/format'
import { addDays } from '../../shared/dates'
import { usePrefs } from '../prefs'

/** One square per day in week columns, darker with more habits (or entries). */
export function Calendar({
  days,
  describe,
}: {
  days: { date: string; count: number }[]
  /** Said on hover, after the date. Habits by default. */
  describe?: (count: number) => string
}) {
  const { t, language } = usePrefs()
  const weeks = Math.ceil(days.length / 7)
  const columns = Array.from({ length: weeks }, (_, week) => days.slice(week * 7, week * 7 + 7))
  const month = (date: string) => formatDate(date, language, { month: 'short' })
  const monday = days[0]!.date

  return (
    <div className="calendar">
      <div className="calendar-grid" style={{ '--weeks': weeks }}>
        {columns.map((column, week) => {
          const first = column[0]!.date
          const starts = week > 0 && month(first) !== month(addDays(first, -7))
          return (
            <small key={first} style={{ gridColumn: week + 2 }}>
              {starts ? month(first) : ''}
            </small>
          )
        })}
        {[0, 2, 4].map((weekday) => (
          <small key={weekday} className="calendar-day" style={{ gridRow: weekday + 2 }}>
            {formatDate(addDays(monday, weekday), language, { weekday: 'short' })}
          </small>
        ))}
        {columns.map((column, week) =>
          column.map((day, weekday) => (
            <span
              key={day.date}
              data-level={day.count}
              style={{ gridColumn: week + 2, gridRow: weekday + 2 }}
              title={`${formatDate(day.date, language, { month: 'short', day: 'numeric' })} · ${(describe ?? t.insights.habitCount)(day.count)}`}
            />
          )),
        )}
      </div>
      <div className="scale" aria-hidden>
        {t.insights.less}
        {[0, 1, 2, 3, 4, 5].map((level) => (
          <span key={level} data-level={level} />
        ))}
        {t.insights.more}
      </div>
    </div>
  )
}

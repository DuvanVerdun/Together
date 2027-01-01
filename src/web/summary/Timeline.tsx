import { formatClock, formatDate, formatHour } from '../../client/format'
import type { Span } from '../../shared/insights'
import { MINUTES_PER_DAY, minutesToClock } from '../../shared/time'
import { usePrefs } from '../prefs'

const HOURS = [0, 6, 12, 18, 24]

/** One row per day across its 24 hours, with blocks for sleep and work. */
export function Timeline({ dates, sleep, work }: { dates: string[]; sleep: Span[]; work: Span[] }) {
  const { t, language } = usePrefs()
  const percent = (minutes: number) => `${(minutes / MINUTES_PER_DAY) * 100}%`
  const clock = (minutes: number) => formatClock(minutesToClock(minutes), language)
  const kinds = [
    ['sleep', sleep, t.habits.sleep],
    ['work', work, t.habits.work],
  ] as const

  return (
    <div className="timeline">
      <ul>
        {dates.map((date) => (
          <li key={date}>
            <small>{formatDate(date, language, { weekday: 'short', day: 'numeric' })}</small>
            <div>
              {kinds.flatMap(([kind, spans, name]) =>
                spans
                  .filter((span) => span.date === date)
                  .map((span) => {
                    const text = `${name} · ${clock(span.from)} – ${clock(span.to)}`
                    return (
                      <span
                        key={`${kind}-${span.from}`}
                        data-kind={kind}
                        role="img"
                        aria-label={text}
                        title={text}
                        style={{ left: percent(span.from), width: percent(span.to - span.from) }}
                      />
                    )
                  }),
              )}
            </div>
          </li>
        ))}
      </ul>
      <div className="timeline-hours" aria-hidden>
        {HOURS.map((hour) => (
          <span key={hour} style={{ left: percent(hour * 60) }}>
            {formatHour(hour, language)}
          </span>
        ))}
      </div>
    </div>
  )
}

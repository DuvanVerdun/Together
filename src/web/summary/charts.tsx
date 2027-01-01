import type { CSSProperties, ReactNode } from 'react'
import { addDays } from '../../shared/dates'
import type { Span } from '../../shared/insights'
import { MINUTES_PER_DAY } from '../../shared/time'
import { formatClock, formatDate } from '../format'
import { Icon, type IconName } from '../Icon'
import { usePrefs } from '../prefs'

/** A card with a small title, as every insight is framed. */
export function Panel({
  title,
  icon,
  note,
  className = '',
  children,
}: {
  title: string
  icon?: IconName
  /** Quiet text at the right of the title. */
  note?: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <section className={`card panel ${className}`} aria-label={title}>
      <header>
        {icon && <Icon name={icon} size={18} />}
        <h2>{title}</h2>
        {note && <small>{note}</small>}
      </header>
      {children}
    </section>
  )
}

/** A half ring filled up to `percent`. */
export function Gauge({ percent, label }: { percent: number; label: string }) {
  const arc = 'M10 62a50 50 0 0 1 100 0'
  return (
    <div className="gauge" role="img" aria-label={label}>
      <svg viewBox="0 0 120 68" aria-hidden>
        <path className="gauge-track" d={arc} />
        {percent > 0 && (
          <path
            className="gauge-fill"
            d={arc}
            pathLength={100}
            strokeDasharray={`${percent} 100`}
          />
        )}
      </svg>
      <strong>{percent}%</strong>
    </div>
  )
}

export interface Column {
  key: string
  value: number
  /** Said on hover. */
  title: string
  tick?: string
}

/** Vertical bars from a shared baseline, with an optional dashed reference line. */
export function Columns({
  columns,
  label,
  reference,
  highlight,
}: {
  columns: Column[]
  label: string
  reference?: { value: number; title: string }
  /** Draws only this bar in color. */
  highlight?: number
}) {
  const top = Math.max(reference?.value ?? 0, ...columns.map((column) => column.value), 1)
  return (
    <div className="columns" role="img" aria-label={label}>
      <div className="columns-plot">
        {columns.map((column, index) => (
          <span key={column.key} title={column.title}>
            <i
              data-quiet={highlight !== undefined && highlight !== index}
              style={{ height: `${(column.value / top) * 100}%` }}
            />
          </span>
        ))}
        {reference && (
          <em style={{ bottom: `${(reference.value / top) * 100}%` }}>{reference.title}</em>
        )}
      </div>
      <div className="columns-ticks" aria-hidden>
        {columns.map((column) => (
          <span key={column.key}>{column.tick}</span>
        ))}
      </div>
    </div>
  )
}

/** One square per day in week columns, darker with more habits (or entries). */
export function Calendar({
  days,
  weeks,
  describe,
}: {
  days: { date: string; count: number }[]
  weeks: number
  /** Said on hover, after the date. Habits by default. */
  describe?: (count: number) => string
}) {
  const { t, language } = usePrefs()
  const columns = Array.from({ length: weeks }, (_, week) => days.slice(week * 7, week * 7 + 7))
  const month = (date: string) => formatDate(date, language, { month: 'short' })
  const monday = days[0]!.date

  return (
    <div className="calendar">
      <div className="calendar-grid" style={{ '--weeks': weeks } as CSSProperties}>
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

export function Legend({ items }: { items: [kind: string, label: string][] }) {
  return (
    <div className="chart-legend">
      {items.map(([kind, label]) => (
        <span key={kind}>
          <i data-kind={kind} />
          {label}
        </span>
      ))}
    </div>
  )
}

const HOURS = [0, 6, 12, 18, 24]

/** One row per day across its 24 hours, with blocks for sleep and work. */
export function Timeline({ dates, sleep, work }: { dates: string[]; sleep: Span[]; work: Span[] }) {
  const { t, language } = usePrefs()
  const percent = (minutes: number) => `${(minutes / MINUTES_PER_DAY) * 100}%`
  const clock = (minutes: number) =>
    formatClock(
      `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`,
      language,
    )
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
            {new Intl.DateTimeFormat(language, { hour: 'numeric', timeZone: 'UTC' }).format(
              new Date(Date.UTC(1970, 0, 1, hour % 24)),
            )}
          </span>
        ))}
      </div>
    </div>
  )
}

/** Weekdays by hours, darker where more was worked. */
export function HourMap({ grid, label }: { grid: number[][]; label: string }) {
  const { language } = usePrefs()
  const most = Math.max(...grid.flat(), 1)
  return (
    <div className="hour-map" role="img" aria-label={label}>
      {grid.map((row, weekday) => {
        const name = formatDate(addDays('2026-01-05', weekday), language, { weekday: 'short' })
        return (
          <div key={weekday}>
            <small>{name}</small>
            {row.map((minutes, hour) => (
              <span
                key={hour}
                data-level={minutes ? Math.ceil((minutes / most) * 4) : 0}
                title={`${name} ${hour}:00 · ${Math.round(minutes)}m`}
              />
            ))}
          </div>
        )
      })}
      <div>
        <small />
        {Array.from({ length: 24 }, (_, hour) => (
          <em key={hour}>{hour % 6 === 0 ? hour : ''}</em>
        ))}
      </div>
    </div>
  )
}

/** A thin bar filled to a share between 0 and 1. */
export function Meter({ share }: { share: number }) {
  return (
    <span className="meter" aria-hidden>
      <span style={{ width: `${Math.min(share, 1) * 100}%` }} />
    </span>
  )
}

// Hours worked per day. Point at or tap a bar to read its value.
import { useState } from 'react'
import type { Day } from '../../shared/day'
import { formatDuration } from '../../shared/time'
import { formatDate } from '../format'
import { usePrefs } from '../prefs'

// Keeps a short day from filling the whole chart.
const MIN_SCALE = 60

export function WorkChart({ days }: { days: Day[] }) {
  const { language } = usePrefs()
  const [picked, setPicked] = useState<string | null>(null)
  const max = Math.max(MIN_SCALE, ...days.map((d) => d.workMin))
  const shown = days.find((d) => d.date === picked) ?? days.at(-1)!
  const weekly = days.length <= 7

  const label = (day: Day) =>
    `${formatDate(day.date, language, { weekday: 'short', month: 'short', day: 'numeric' })}: ${formatDuration(day.workMin)}`

  return (
    <div className="chart">
      <p className="chart-readout" data-testid="chart-readout">
        <strong>{label(shown)}</strong>
      </p>
      <div className="bars" onMouseLeave={() => setPicked(null)}>
        {days.map((day) => (
          <button
            key={day.date}
            aria-label={label(day)}
            // Others fade only while a day is being pointed at.
            data-dimmed={picked !== null && day.date !== picked}
            onMouseEnter={() => setPicked(day.date)}
            onFocus={() => setPicked(day.date)}
            onClick={() => setPicked(day.date)}
          >
            <span style={{ height: `${(day.workMin / max) * 100}%` }} />
          </button>
        ))}
      </div>
      <div className={weekly ? 'axis' : 'axis ends'} aria-hidden>
        {(weekly ? days : [days[0]!, days.at(-1)!]).map((day) => (
          <span key={day.date}>
            {formatDate(
              day.date,
              language,
              weekly ? { weekday: 'short' } : { month: 'short', day: 'numeric' },
            )}
          </span>
        ))}
      </div>
    </div>
  )
}

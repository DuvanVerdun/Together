import { weekdayName } from '../../client/summary/consistency'
import { usePrefs } from '../prefs'

/** Weekdays by hours, darker where more was worked. */
export function HourMap({ grid, label }: { grid: number[][]; label: string }) {
  const { language } = usePrefs()
  const most = Math.max(...grid.flat(), 1)
  return (
    <div className="hour-map" role="img" aria-label={label}>
      {grid.map((row, weekday) => {
        const name = weekdayName(weekday, language, 'short')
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

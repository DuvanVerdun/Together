import { useEffect, type CSSProperties } from 'react'
import { HABITS } from '../../shared/day'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import './celebration.css'

export const CELEBRATION_MS = 3200
/** When the star lands, matching the delays in celebration.css. */
export const STAR_MS = 1000
const SPARKS = 16

/** Places an element at its share of a full turn. */
const turn = (index: number, count: number): CSSProperties => ({
  '--turn': `${(index * 360) / count}deg`,
  '--order': index,
})

/** Shown when all habits are done. Tap to skip. */
export function Celebration({ onDone }: { onDone: () => void }) {
  const { t } = usePrefs()

  useEffect(() => {
    const buzz = setTimeout(() => navigator.vibrate?.([40, 60, 90]), STAR_MS)
    const end = setTimeout(onDone, CELEBRATION_MS)
    return () => {
      clearTimeout(buzz)
      clearTimeout(end)
    }
  }, [onDone])

  return (
    // It ends by itself, so nobody needs the press to go on.
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events
    <div className="celebration" role="status" aria-label={t.perfectDay} onClick={onDone}>
      <div className="burst" aria-hidden>
        {HABITS.map((habit, i) => (
          <span key={habit} className="gather" style={turn(i, HABITS.length)}>
            <Icon name={habit} size={28} />
          </span>
        ))}
        <span className="wave" />
        <span className="wave" />
        {Array.from({ length: SPARKS }, (_, i) => (
          <span key={i} className="spark" style={turn(i, SPARKS)}>
            {i % 2 === 0 && <Icon name="star" size={16} />}
          </span>
        ))}
        <span className="medal">
          <Icon name="star" size={72} />
        </span>
      </div>
      <p>{t.perfectDay}</p>
    </div>
  )
}

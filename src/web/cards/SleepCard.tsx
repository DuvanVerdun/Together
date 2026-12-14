import { useState, type ReactNode } from 'react'
import type { Day } from '../../shared/day'
import { formatDuration, sleepMinutes } from '../../shared/time'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import { Card } from './Card'

type Sleep = NonNullable<Day['sleep']>

interface Props {
  sleep: Day['sleep']
  readOnly: boolean
  action?: ReactNode
  onChange: (sleep: Day['sleep']) => void
}

/** Saves once both bedtime and wake-up are filled. */
export function SleepCard({ sleep, readOnly, action, onChange }: Props) {
  const { t } = usePrefs()
  const [draft, setDraft] = useState<Sleep | null>(null)
  const { start, end } = draft ?? sleep ?? { start: '', end: '' }

  function update(next: Sleep) {
    if (next.start && next.end && next.start !== next.end) {
      setDraft(null)
      onChange(next)
    } else {
      setDraft(next)
    }
  }

  const total = sleep && (
    <div className="sleep-total">
      <output>{formatDuration(sleepMinutes(sleep.start, sleep.end))}</output>
      {!readOnly && (
        <button
          className="ghost-icon"
          aria-label={t.clear}
          title={t.clear}
          onClick={() => {
            setDraft(null)
            onChange(null)
          }}
        >
          <Icon name="close" size={16} />
        </button>
      )}
    </div>
  )

  return (
    <Card
      habit="sleep"
      done={sleep !== null}
      readOnly={readOnly}
      note={t.lastNight}
      action={action}
    >
      <div className="sleep-row">
        <label>
          {t.bedtime}
          <input
            type="time"
            className="field"
            value={start}
            onChange={(e) => update({ start: e.target.value, end })}
          />
        </label>
        <label>
          {t.wakeUp}
          <input
            type="time"
            className="field"
            value={end}
            onChange={(e) => update({ start, end: e.target.value })}
          />
        </label>
      </div>
      {total}
    </Card>
  )
}

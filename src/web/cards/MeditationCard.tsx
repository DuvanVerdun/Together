import { useState } from 'react'
import { formatDuration, MINUTES_PER_DAY, parseDuration } from '../../shared/time'
import { usePrefs } from '../prefs'
import { Card } from './Card'

const STEPS = [-1, 1, 5, 10]

interface Props {
  minutes: number
  readOnly: boolean
  onChange: (minutes: number) => void
}

/** Add time with a chip, or type the exact amount. */
export function MeditationCard({ minutes, readOnly, onChange }: Props) {
  const { t } = usePrefs()
  const [draft, setDraft] = useState<string | null>(null)
  const typed = draft === null ? null : parseDuration(draft)

  function commit() {
    if (typed !== null && typed !== minutes) onChange(typed)
    setDraft(null)
  }

  const clamp = (value: number) => Math.min(MINUTES_PER_DAY, Math.max(0, value))

  const input = (
    <input
      className="duration"
      aria-label={t.habits.meditation}
      inputMode="numeric"
      enterKeyHint="done"
      autoComplete="off"
      value={draft ?? formatDuration(minutes)}
      onFocus={(e) => e.target.select()}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && typed !== null) e.currentTarget.blur()
        if (e.key === 'Escape') setDraft(null)
      }}
    />
  )

  return (
    <Card habit="meditation" done={minutes > 0} readOnly={readOnly} value={input}>
      {!readOnly && (
        <div className="chips">
          {STEPS.map((step) => (
            <button
              key={step}
              className="chip"
              disabled={step < 0 && minutes === 0}
              onClick={() => onChange(clamp(minutes + step))}
            >
              {step < 0 ? '−' : '+'}
              {formatDuration(Math.abs(step))}
            </button>
          ))}
        </div>
      )}
      <p className="field-hint" aria-live="polite">
        {draft === null ? '' : typed === null ? t.durationHint : `= ${formatDuration(typed)}`}
      </p>
    </Card>
  )
}

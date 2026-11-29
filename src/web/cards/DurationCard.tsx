// Work and meditation: tap a chip to add time, or type the exact amount.
import { useState } from 'react'
import { formatDuration, MINUTES_PER_DAY, parseDuration } from '../../shared/time'
import { usePrefs } from '../prefs'
import { Card } from './Card'

export const DURATION_STEPS = {
  work: [-15, 15, 30, 60, 120],
  meditation: [-1, 1, 5, 10, 15],
}

interface Props {
  habit: keyof typeof DURATION_STEPS
  minutes: number
  readOnly: boolean
  onChange: (minutes: number) => void
}

export function DurationCard({ habit, minutes, readOnly, onChange }: Props) {
  const { t } = usePrefs()
  const [draft, setDraft] = useState<string | null>(null)
  const typed = draft === null ? null : parseDuration(draft)

  function commit() {
    if (typed !== null && typed !== minutes) onChange(typed)
    setDraft(null)
  }

  const clamp = (value: number) => Math.min(MINUTES_PER_DAY, Math.max(0, value))

  return (
    <Card habit={habit} done={minutes > 0} readOnly={readOnly}>
      <div className="duration-row">
        <input
          className="duration"
          aria-label={t.habits[habit]}
          inputMode={habit === 'meditation' ? 'numeric' : 'text'}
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
        {minutes > 0 && !readOnly && (
          <button className="icon-button" aria-label={t.clear} title={t.clear} onClick={() => onChange(0)}>
            ✕
          </button>
        )}
      </div>
      {!readOnly && (
        <>
          <p className="field-hint" aria-live="polite">
            {draft === null ? '' : typed === null ? t.durationHint : `= ${formatDuration(typed)}`}
          </p>
          <div className="chips">
            {DURATION_STEPS[habit].map((step) => (
              <button
                key={step}
                disabled={step < 0 && minutes === 0}
                onClick={() => onChange(clamp(minutes + step))}
              >
                {step < 0 ? '−' : '+'}
                {formatDuration(Math.abs(step))}
              </button>
            ))}
          </div>
        </>
      )}
    </Card>
  )
}

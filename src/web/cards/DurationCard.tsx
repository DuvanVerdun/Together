// Work and meditation: tap a chip to add time, or type the exact amount.
import { useState } from 'react'
import { formatDuration, MINUTES_PER_DAY, parseDuration } from '../../shared/time'
import { usePrefs } from '../prefs'
import { Card } from './Card'

export const DURATION_STEPS = {
  work: [-15, 15, 30, 60],
  meditation: [-1, 1, 5, 10],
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
  // Work is the priority: its number gets the whole width.
  const large = habit === 'work'

  function commit() {
    if (typed !== null && typed !== minutes) onChange(typed)
    setDraft(null)
  }

  const clamp = (value: number) => Math.min(MINUTES_PER_DAY, Math.max(0, value))

  const input = (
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
  )

  return (
    <Card habit={habit} done={minutes > 0} readOnly={readOnly} value={!large && input}>
      {large && input}
      {!readOnly && (
        <div className="chips">
          {DURATION_STEPS[habit].map((step) => (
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

import { useState } from 'react'
import { formatDuration, MINUTES_PER_DAY, parseDuration } from '../../shared/time'
import { formatCountdown } from '../../shared/timer'
import { usePrefs } from '../prefs'
import type { Meditation } from '../useMeditation'
import { Card } from './Card'

const STEPS = [-1, 1, 5, 10]

interface Props {
  minutes: number
  readOnly: boolean
  onChange: (minutes: number) => void
  /** Only for today: the chips then set a countdown instead of adding time. */
  timer?: { meditation: Meditation; date: string }
}

/** Set a countdown with the chips, or type the exact amount. */
export function MeditationCard({ minutes, readOnly, onChange, timer }: Props) {
  const { t } = usePrefs()
  const [draft, setDraft] = useState<string | null>(null)
  const [length, setLength] = useState(0)
  const typed = draft === null ? null : parseDuration(draft)
  const running = timer?.meditation.countdown
  const target = timer ? length : minutes
  const change = timer ? setLength : onChange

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
      {!readOnly && !running && (
        <div className="chips">
          {STEPS.map((step) => (
            <button
              key={step}
              className="chip"
              disabled={step < 0 && target === 0}
              onClick={() => change(clamp(target + step))}
            >
              {step < 0 ? '−' : '+'}
              {formatDuration(Math.abs(step))}
            </button>
          ))}
        </div>
      )}
      {!readOnly && timer && !running && (
        <button
          className="chip"
          disabled={length === 0}
          onClick={() => {
            timer.meditation.start(timer.date, length)
            setLength(0)
          }}
        >
          {length === 0 ? t.timer.start : `${t.timer.start} ${formatDuration(length)}`}
        </button>
      )}
      {!readOnly && running && (
        <>
          <p className="countdown" role="timer">
            {formatCountdown(timer.meditation.secondsLeft)}
          </p>
          <button className="chip" onClick={timer.meditation.stop}>
            {t.timer.stop}
          </button>
        </>
      )}
      <p className="field-hint" aria-live="polite">
        {draft === null ? '' : typed === null ? t.durationHint : `= ${formatDuration(typed)}`}
      </p>
    </Card>
  )
}

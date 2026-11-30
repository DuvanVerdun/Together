// What you intend to do today, written whenever you like and checked off later.
import { useEffect, useRef, useState } from 'react'
import { PLAN_MAX_LENGTH } from '../../shared/day'
import { usePrefs } from '../prefs'
import { Card } from './Card'
import { CheckButton } from './CheckButton'

// The counter only appears when space is running out.
const SHOW_LEFT_FROM = 20

interface Props {
  plan: string
  done: boolean
  /** The day is over: an unchecked plan was written but not checked. */
  past: boolean
  readOnly: boolean
  onWrite: (plan: string) => void
  onToggle: (done: boolean) => void
}

export function PlanCard({ plan, done, past, readOnly, onWrite, onToggle }: Props) {
  const { t } = usePrefs()
  const [draft, setDraft] = useState<string | null>(null)
  const field = useRef<HTMLTextAreaElement>(null)
  const text = draft ?? plan
  const left = PLAN_MAX_LENGTH - text.length
  const question = past ? t.plan.askPast : t.plan.ask

  function commit() {
    if (draft !== null && draft.trim() !== plan) onWrite(draft.trim())
    setDraft(null)
  }

  // Leaving the app mid-sentence still saves what was written.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') field.current?.blur()
    }
    document.addEventListener('visibilitychange', onHide)
    return () => document.removeEventListener('visibilitychange', onHide)
  }, [])

  return (
    <Card
      habit="plan"
      done={done}
      readOnly={readOnly}
      note={plan && !done ? (past ? t.plan.missed : t.plan.pending) : undefined}
    >
      {readOnly ? (
        <p className={plan ? 'plan-text' : 'plan-text muted'}>
          {plan || (past ? t.plan.nonePast : t.plan.none)}
        </p>
      ) : (
        <textarea
          ref={field}
          className="field plan-text"
          rows={2}
          maxLength={PLAN_MAX_LENGTH}
          aria-label={question}
          placeholder={question}
          enterKeyHint="done"
          value={text}
          // A plan is one short paragraph: Enter saves it.
          onChange={(e) => setDraft(e.target.value.replace(/\n+/g, ' '))}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              e.currentTarget.blur()
            }
          }}
        />
      )}
      {/* There is something to check only once a plan is saved. */}
      {plan && (!readOnly || done) && (
        <CheckButton checked={done} question={t.plan.check} onChange={onToggle} />
      )}
      <p className="field-hint" aria-live="polite">
        {draft !== null && left <= SHOW_LEFT_FROM ? t.plan.left(left) : ''}
      </p>
    </Card>
  )
}

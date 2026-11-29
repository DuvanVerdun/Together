// A single check, with an optional note about what you did.
import { useState, type ReactNode } from 'react'
import { NOTE_MAX_LENGTH } from '../../shared/day'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import { Card } from './Card'

interface Props {
  done: boolean
  note: string
  readOnly: boolean
  action?: ReactNode
  onToggle: (done: boolean) => void
  onNote: (note: string) => void
}

export function ActivityCard({ done, note, readOnly, action, onToggle, onNote }: Props) {
  const { t } = usePrefs()
  const [draft, setDraft] = useState<string | null>(null)

  function commit() {
    if (draft !== null && draft !== note) onNote(draft)
    setDraft(null)
  }

  return (
    <Card habit="activity" done={done} readOnly={readOnly} action={action}>
      <div className="activity">
        <button className="chip activity-toggle" aria-pressed={done} onClick={() => onToggle(!done)}>
          {done && <Icon name="check" size={18} />}
          {done ? t.done : t.markDone}
        </button>
        {done && (!readOnly || note) && (
          <input
            className="field"
            aria-label={t.activityPlaceholder}
            placeholder={t.activityPlaceholder}
            maxLength={NOTE_MAX_LENGTH}
            enterKeyHint="done"
            value={draft ?? note}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur()
            }}
          />
        )}
      </div>
    </Card>
  )
}

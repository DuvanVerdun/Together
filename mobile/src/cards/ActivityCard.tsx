import { useCallback, useRef, useState, type ReactNode } from 'react'
import { View, type TextInputInstance } from 'react-native'
import { NOTE_MAX_LENGTH } from '@shared/day'
import { useBlurOnLeave } from '../hooks'
import { usePrefs } from '../prefs'
import { Field } from '../ui'
import { Card } from './Card'
import { CheckButton } from './CheckButton'

interface Props {
  done: boolean
  note: string
  readOnly: boolean
  proof?: ReactNode
  onToggle: (done: boolean) => void
  onNote: (note: string) => void
}

/** A check, with an optional note. */
export function ActivityCard({ done, note, readOnly, proof, onToggle, onNote }: Props) {
  const { t } = usePrefs()
  const [draft, setDraft] = useState<string | null>(null)
  const field = useRef<TextInputInstance>(null)
  const showNote = done && (!readOnly || note !== '')

  function commit() {
    if (draft !== null && draft !== note) onNote(draft)
    setDraft(null)
  }

  useBlurOnLeave(useCallback(() => field.current?.blur(), []))

  return (
    <Card habit="activity" done={done} action={proof}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <CheckButton
          checked={done}
          question={t.markDone}
          locked={readOnly}
          style={showNote ? { paddingHorizontal: 16 } : { flex: 1 }}
          onChange={onToggle}
        />
        {showNote && (
          <Field
            ref={field}
            style={{ flex: 1, minHeight: 42 }}
            accessibilityLabel={t.activityPlaceholder}
            placeholder={t.activityPlaceholder}
            maxLength={NOTE_MAX_LENGTH}
            returnKeyType="done"
            editable={!readOnly}
            value={draft ?? note}
            onChangeText={setDraft}
            onBlur={commit}
          />
        )}
      </View>
    </Card>
  )
}

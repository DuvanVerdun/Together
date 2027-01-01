import { useCallback, useRef, useState } from 'react'
import { type TextInputInstance } from 'react-native'
import { PLAN_MAX_LENGTH } from '@shared/day'
import { useBlurOnLeave } from '../hooks'
import { usePrefs } from '../prefs'
import { Field, Text } from '../ui'
import { Card } from './Card'
import { CheckButton } from './CheckButton'

/** The counter appears at this many characters left. */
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

/** Today's plan, written at any time and checked off later. */
export function PlanCard({ plan, done, past, readOnly, onWrite, onToggle }: Props) {
  const { t, theme } = usePrefs()
  const [draft, setDraft] = useState<string | null>(null)
  const [focused, setFocused] = useState(false)
  const field = useRef<TextInputInstance>(null)
  const text = draft ?? plan
  const left = PLAN_MAX_LENGTH - text.length
  const question = past ? t.plan.askPast : t.plan.ask

  function commit() {
    if (draft !== null && draft.trim() !== plan) onWrite(draft.trim())
    setDraft(null)
    setFocused(false)
  }

  useBlurOnLeave(useCallback(() => field.current?.blur(), []))

  return (
    <Card
      habit="plan"
      done={done}
      note={plan && !done ? (past ? t.plan.missed : t.plan.pending) : undefined}
      hint={draft !== null && left <= SHOW_LEFT_FROM ? t.plan.left(left) : ''}
    >
      {readOnly ? (
        <Text
          size={17}
          tone={plan ? 'text' : 'muted'}
          style={{ paddingHorizontal: 4, lineHeight: 24 }}
        >
          {plan || (past ? t.plan.nonePast : t.plan.none)}
        </Text>
      ) : (
        <Field
          ref={field}
          multiline
          numberOfLines={2}
          submitBehavior="blurAndSubmit"
          returnKeyType="done"
          maxLength={PLAN_MAX_LENGTH}
          accessibilityLabel={question}
          placeholder={question}
          value={text}
          onChangeText={(value) => setDraft(value.replace(/\n+/g, ' '))}
          onFocus={() => setFocused(true)}
          onBlur={commit}
          style={{
            minHeight: 64,
            paddingVertical: 8,
            paddingHorizontal: 12,
            textAlignVertical: 'top',
            fontSize: 17,
            lineHeight: 24,
            backgroundColor: text && !focused ? 'transparent' : theme.sunken,
          }}
        />
      )}
      {plan !== '' && (!readOnly || done) && (
        <CheckButton checked={done} question={t.plan.check} locked={readOnly} onChange={onToggle} />
      )}
    </Card>
  )
}

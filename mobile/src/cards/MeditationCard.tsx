import { useCallback, useRef, useState } from 'react'
import { View, type TextInputInstance } from 'react-native'
import { formatDuration, MINUTES_PER_DAY, parseDuration } from '@shared/time'
import { useBlurOnLeave } from '../hooks'
import { usePrefs } from '../prefs'
import { Chip, Field, Text } from '../ui'
import { Card } from './Card'

const STEPS = [-1, 1, 5, 10]

interface Props {
  minutes: number
  readOnly: boolean
  onChange: (minutes: number) => void
}

const clamp = (value: number) => Math.min(MINUTES_PER_DAY, Math.max(0, value))

/** Add time with a chip, or type the exact amount. */
export function MeditationCard({ minutes, readOnly, onChange }: Props) {
  const { t, theme } = usePrefs()
  const [draft, setDraft] = useState<string | null>(null)
  const [focused, setFocused] = useState(false)
  const field = useRef<TextInputInstance>(null)
  const typed = draft === null ? null : parseDuration(draft)

  function commit() {
    if (typed !== null && typed !== minutes) onChange(typed)
    setDraft(null)
    setFocused(false)
  }

  useBlurOnLeave(useCallback(() => field.current?.blur(), []))

  const input = (
    <Field
      ref={field}
      accessibilityLabel={t.habits.meditation}
      style={{
        width: 108,
        minHeight: 0,
        paddingVertical: 2,
        paddingHorizontal: 6,
        textAlign: 'right',
        fontFamily: 'Figtree_600SemiBold',
        fontSize: 22,
        backgroundColor: focused ? theme.sunken : 'transparent',
      }}
      keyboardType="numeric"
      returnKeyType="done"
      selectTextOnFocus
      editable={!readOnly}
      value={draft ?? formatDuration(minutes)}
      onFocus={() => setFocused(true)}
      onChangeText={setDraft}
      onBlur={commit}
    />
  )

  const hint = draft === null ? '' : typed === null ? t.durationHint : `= ${formatDuration(typed)}`

  return (
    <Card habit="meditation" done={minutes > 0} value={input} hint={hint}>
      {!readOnly && (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {STEPS.map((step) => (
            <Chip
              key={step}
              label={`${step < 0 ? '−' : '+'}${formatDuration(Math.abs(step))}`}
              disabled={step < 0 && minutes === 0}
              style={{ flex: 1 }}
              onPress={() => onChange(clamp(minutes + step))}
            >
              <Text weight={500}>
                {step < 0 ? '−' : '+'}
                {formatDuration(Math.abs(step))}
              </Text>
            </Chip>
          ))}
        </View>
      )}
      {readOnly && <View style={{ height: 8 }} />}
    </Card>
  )
}


import { useCallback, useRef, useState } from 'react'
import { View, type TextInputInstance } from 'react-native'
import { formatDuration, MINUTES_PER_DAY, parseDuration } from '@shared/time'
import { useBlurOnLeave } from '../hooks'
import { usePrefs } from '../prefs'
import type { Meditation } from '../useMeditation'
import { formatCountdown } from '@shared/timer'
import { Chip, Field, Text } from '../ui'
import { Card } from './Card'

const STEPS = [-1, 1, 5, 10]

interface Props {
  minutes: number
  readOnly: boolean
  onChange: (minutes: number) => void
  /** Only for today: the chips then set a countdown instead of adding time. */
  timer?: { meditation: Meditation; date: string }
}

const clamp = (value: number) => Math.min(MINUTES_PER_DAY, Math.max(0, value))

/** Set a countdown with the chips, or type the exact amount. */
export function MeditationCard({ minutes, readOnly, onChange, timer }: Props) {
  const { t, theme } = usePrefs()
  const [draft, setDraft] = useState<string | null>(null)
  const [focused, setFocused] = useState(false)
  const field = useRef<TextInputInstance>(null)
  const [length, setLength] = useState(0)
  const typed = draft === null ? null : parseDuration(draft)
  const running = timer?.meditation.countdown
  const target = timer ? length : minutes
  const change = timer ? setLength : onChange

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
      {!readOnly && !running && (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {STEPS.map((step) => (
            <Chip
              key={step}
              label={`${step < 0 ? '−' : '+'}${formatDuration(Math.abs(step))}`}
              disabled={step < 0 && target === 0}
              style={{ flex: 1 }}
              onPress={() => change(clamp(target + step))}
            >
              <Text weight={500}>
                {step < 0 ? '−' : '+'}
                {formatDuration(Math.abs(step))}
              </Text>
            </Chip>
          ))}
        </View>
      )}
      {!readOnly && timer && !running && (
        <Chip
          label={length === 0 ? t.timer.start : `${t.timer.start} ${formatDuration(length)}`}
          disabled={length === 0}
          onPress={() => {
            timer.meditation.start(timer.date, length)
            setLength(0)
          }}
        >
          <Text weight={500}>
            {length === 0 ? t.timer.start : `${t.timer.start} ${formatDuration(length)}`}
          </Text>
        </Chip>
      )}
      {!readOnly && running && (
        <>
          <Text display size={52} align="center" accessibilityRole="timer">
            {formatCountdown(timer.meditation.secondsLeft)}
          </Text>
          <Chip label={t.timer.stop} onPress={timer.meditation.stop}>
            <Text weight={500}>{t.timer.stop}</Text>
          </Chip>
        </>
      )}
      {readOnly && <View style={{ height: 8 }} />}
    </Card>
  )
}


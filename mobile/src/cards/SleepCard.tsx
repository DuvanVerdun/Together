import { formatClock } from '@client/format'
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker'
import type { Day } from '@shared/day'
import { clockToMinutes, formatDuration, sleepMinutes } from '@shared/time'
import { useState } from 'react'
import { View } from 'react-native'
import { usePrefs } from '../prefs'
import { GhostIcon, Tap, Text } from '../ui'
import { Card } from './Card'

type Sleep = NonNullable<Day['sleep']>

interface Props {
  sleep: Day['sleep']
  readOnly: boolean
  onChange: (sleep: Day['sleep']) => void
}

const pad = (value: number) => String(value).padStart(2, '0')

/** Opens Android's clock and hands back "HH:MM". */
function pickTime(current: string, onPick: (clock: string) => void) {
  const value = new Date()
  if (current) {
    const minutes = clockToMinutes(current)
    value.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0)
  }
  DateTimePickerAndroid.open({
    value,
    mode: 'time',
    is24Hour: false,
    onValueChange: (_, date) => onPick(`${pad(date.getHours())}:${pad(date.getMinutes())}`),
  })
}

/** Saves once both bedtime and wake-up are filled. */
export function SleepCard({ sleep, readOnly, onChange }: Props) {
  const { t, theme, language } = usePrefs()
  const [draft, setDraft] = useState<Sleep | null>(null)
  const { start, end } = draft ?? sleep ?? { start: '', end: '' }

  function update(next: Sleep) {
    if (next.start && next.end && next.start !== next.end) {
      setDraft(null)
      onChange(next)
    } else {
      setDraft(next)
    }
  }

  const time = (label: string, clock: string, set: (clock: string) => void) => (
    <View style={{ flex: 1, gap: 6 }}>
      <Text size={12} tone="muted">
        {label}
      </Text>
      <Tap
        accessibilityRole="button"
        accessibilityLabel={label}
        disabled={readOnly}
        onPress={() => pickTime(clock, set)}
        style={{
          minHeight: 46,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 12,
          backgroundColor: theme.sunken,
        }}
      >
        <Text size={17} weight={500} tone={clock ? 'text' : 'muted'}>
          {clock ? formatClock(clock, language) : '--:--'}
        </Text>
      </Tap>
    </View>
  )

  return (
    <Card habit="sleep" done={sleep !== null} note={t.lastNight}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {time(t.bedtime, start, (clock) => update({ start: clock, end }))}
        {time(t.wakeUp, end, (clock) => update({ start, end: clock }))}
      </View>
      {sleep && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 2,
            paddingLeft: readOnly ? 0 : 42,
          }}
        >
          <Text size={32} weight={700} style={{ lineHeight: 44 }}>
            {formatDuration(sleepMinutes(sleep.start, sleep.end))}
          </Text>
          {!readOnly && (
            <GhostIcon
              icon="close"
              label={t.clear}
              size={16}
              onPress={() => {
                setDraft(null)
                onChange(null)
              }}
            />
          )}
        </View>
      )}
    </Card>
  )
}

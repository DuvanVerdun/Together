import { View } from 'react-native'
import { addDays } from '@shared/dates'
import { JOURNALS, type PublicUser } from '@shared/day'
import { dayOn } from '@shared/stats'
import { formatDate } from '@web/format'
import { JournalCard } from '../cards/JournalCard'
import { usePrefs } from '../prefs'
import type { DaysApi } from '../useDays'
import { GhostIcon, Tap, Text } from '../ui'

interface Props {
  owner: PublicUser
  history: DaysApi
  /** Looking at your partner. */
  readOnly: boolean
  date: string
  today: string
  onDateChange: (date: string) => void
}

const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** One day's two lists. Only today can be written: every other day is read only. */
export function JournalView({ owner, history, readOnly, date, today, onDateChange }: Props) {
  const { t, language } = usePrefs()
  const day = dayOn(history.days, date)
  const past = date < today
  const relative = date === today ? t.today : date === addDays(today, -1) ? t.yesterday : null
  const subtitle = [
    relative ? upper(relative) : null,
    upper(formatDate(date, language, { weekday: relative ? undefined : 'long', month: 'long', day: 'numeric' })),
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 4, paddingHorizontal: 4 }}>
        <View style={{ flex: 1 }}>
          <Tap accessibilityRole="button" onPress={() => onDateChange(today)}>
            <Text display size={44} style={{ lineHeight: 48 }}>
              {t.journal}
            </Text>
          </Tap>
          <Text tone="muted">
            {subtitle}
            {(readOnly || past) && ` · ${t.readOnly}`}
          </Text>
        </View>
        <View style={{ flexDirection: 'row' }}>
          <GhostIcon icon="left" label={t.previousDay} size={20} onPress={() => onDateChange(addDays(date, -1))} />
          <GhostIcon icon="right" label={t.nextDay} size={20} disabled={date >= today} onPress={() => onDateChange(addDays(date, 1))} />
        </View>
      </View>

      <View key={`${owner.id}-${date}`} style={{ gap: 12 }}>
        {JOURNALS.map((kind) => (
          <JournalCard
            key={kind}
            kind={kind}
            entries={day[kind]}
            readOnly={readOnly || past}
            past={past}
            onChange={(entries) => history.save(date, { [kind]: entries })}
          />
        ))}
      </View>
    </View>
  )
}

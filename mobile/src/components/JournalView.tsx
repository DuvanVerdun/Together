import { capitalize } from '@client/format'
import type { DaysApi } from '@client/useDays'
import { JOURNALS, type PublicUser } from '@shared/day'
import { dayOn } from '@shared/stats'
import { View } from 'react-native'
import { JournalCard } from '../cards/JournalCard'
import { usePrefs } from '../prefs'
import { Text } from '../ui'
import { DayHeader } from './DayHeader'

interface Props {
  owner: PublicUser
  history: DaysApi
  /** Looking at your partner. */
  readOnly: boolean
  date: string
  today: string
  onDateChange: (date: string) => void
}

/** One day's two lists. Only today can be written: every other day is read only. */
export function JournalView({ owner, history, readOnly, date, today, onDateChange }: Props) {
  const { t } = usePrefs()
  const day = dayOn(history.days, date)
  const past = date < today

  return (
    <View style={{ gap: 12 }}>
      <DayHeader date={date} today={today} onDateChange={onDateChange}>
        {(readOnly || past) && <Text tone="muted">{capitalize(t.readOnly)}</Text>}
      </DayHeader>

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

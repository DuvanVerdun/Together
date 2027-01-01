import { addDays } from '@shared/dates'
import type { ReactNode } from 'react'
import { View } from 'react-native'
import { usePrefs } from '../prefs'
import { GhostIcon } from '../ui'
import { DateTitle } from './DateTitle'

interface Props {
  date: string
  today: string
  onDateChange: (date: string) => void
  /** Under the date. */
  children: ReactNode
}

/** The day you are looking at, with arrows to the days around it. */
export function DayHeader({ date, today, onDateChange, children }: Props) {
  const { t } = usePrefs()
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        marginBottom: 4,
        paddingHorizontal: 4,
      }}
    >
      <View style={{ flex: 1 }}>
        <DateTitle date={date} onPress={() => onDateChange(today)} />
        {children}
      </View>
      <View style={{ flexDirection: 'row' }}>
        <GhostIcon
          icon="left"
          label={t.previousDay}
          size={20}
          onPress={() => onDateChange(addDays(date, -1))}
        />
        <GhostIcon
          icon="right"
          label={t.nextDay}
          size={20}
          disabled={date >= today}
          onPress={() => onDateChange(addDays(date, 1))}
        />
      </View>
    </View>
  )
}

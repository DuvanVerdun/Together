import { weekdayName } from '@client/summary/consistency'
import { View } from 'react-native'
import { usePrefs } from '../prefs'
import { tint } from '../theme'
import { Text } from '../ui'
import { Tick } from './charts'

const HEAT = [0.28, 0.52, 0.76, 1]

/** Weekdays by hours, darker where more was worked. */
export function HourMap({ grid, label }: { grid: number[][]; label: string }) {
  const { theme, language } = usePrefs()
  const most = Math.max(...grid.flat(), 1)
  return (
    <View accessibilityLabel={label} style={{ gap: 3, marginTop: 6 }}>
      {grid.map((row, weekday) => (
        <View key={weekday} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
          <Text size={11} tone="muted" numberOfLines={1} style={{ width: 32 }}>
            {weekdayName(weekday, language, 'short')}
          </Text>
          {row.map((minutes, hour) => (
            <View
              key={hour}
              style={{
                flex: 1,
                height: 18,
                borderRadius: 3,
                backgroundColor: minutes
                  ? tint(theme.accent, HEAT[Math.ceil((minutes / most) * 4) - 1]!)
                  : theme.line,
              }}
            />
          ))}
        </View>
      ))}
      <View style={{ flexDirection: 'row', gap: 2, height: 14 }}>
        <View style={{ width: 32 }} />
        {Array.from({ length: 24 }, (_, hour) => (
          <View key={hour} style={{ flex: 1 }}>
            {hour % 6 === 0 ? <Tick width={24}>{String(hour)}</Tick> : null}
          </View>
        ))}
      </View>
    </View>
  )
}

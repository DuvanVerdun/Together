import { View } from 'react-native'
import { usePrefs } from '../prefs'
import { Text } from '../ui'

/** A problem, said over the screen without blocking it. */
export function Toast({ bottom, children }: { bottom: number; children: string }) {
  const { theme } = usePrefs()
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', left: 14, right: 14, bottom, alignItems: 'center' }}
    >
      <View
        accessibilityRole="alert"
        style={{
          paddingHorizontal: 18,
          paddingVertical: 10,
          borderRadius: 20,
          backgroundColor: theme.error,
        }}
      >
        <Text size={13} weight={600} align="center" style={{ color: theme.bg }}>
          {children}
        </Text>
      </View>
    </View>
  )
}

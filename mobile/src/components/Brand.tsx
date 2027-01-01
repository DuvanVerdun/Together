import { View } from 'react-native'
import { Logo } from '../Logo'
import { usePrefs } from '../prefs'
import { Text } from '../ui'

/** The Two halves mark and the name. */
export function Brand({ size = 26 }: { size?: number }) {
  const { theme } = usePrefs()
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: size * 0.28,
      }}
    >
      <Logo color={theme.accent} size={size * 0.91} />
      <Text display weight={500} size={size}>
        Together
      </Text>
    </View>
  )
}

import { View } from 'react-native'
import { Logo } from '../Logo'
import { usePrefs } from '../prefs'
import { Text } from '../ui'

/** The Bloom mark and the name. */
export function Brand({ size = 26 }: { size?: number }) {
  const { theme } = usePrefs()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: size * 0.3 }}>
      <Logo color={theme.accent} size={size * 0.85} />
      <Text display weight={500} size={size} style={{ lineHeight: size * 1.15 }}>
        Together
      </Text>
    </View>
  )
}

import { useWindowDimensions } from 'react-native'
import { formatDate } from '@web/format'
import { usePrefs } from '../prefs'
import { Tap, Text } from '../ui'

const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** The day you are looking at, as big as a title. Tap it to go back to today. */
export function DateTitle({ date, onPress }: { date: string; onPress: () => void }) {
  const { language } = usePrefs()
  const { width } = useWindowDimensions()
  /** "30 de septiembre" has to fit beside the arrows on a narrow phone. */
  const size = language === 'es' ? Math.min(44, width * 0.108) : 44
  return (
    <Tap accessibilityRole="button" onPress={onPress}>
      <Text display size={size} style={{ lineHeight: size * 1.1 }}>
        {upper(formatDate(date, language, { weekday: 'long', month: 'long', day: 'numeric' }))}
      </Text>
    </Tap>
  )
}

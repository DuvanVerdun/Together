import { formatDayTitle } from '@web/format'
import { usePrefs } from '../prefs'
import { Tap, Text } from '../ui'

const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** The day you are looking at, always on one line. Tap it to go back to today. */
export function DateTitle({ date, onPress }: { date: string; onPress: () => void }) {
  const { language } = usePrefs()
  return (
    <Tap accessibilityRole="button" onPress={onPress}>
      {/* Android cuts the tail of a "J" or a "g" in a shorter line. The margins give the extra height back. */}
      <Text
        display
        size={44}
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{ lineHeight: 60, marginVertical: -6 }}
      >
        {upper(formatDayTitle(date, language, true))}
      </Text>
    </Tap>
  )
}

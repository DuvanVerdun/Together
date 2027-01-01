import { formatDayTitle } from '../../client/format'
import { DESKTOP_QUERY, useMediaQuery } from '../hooks'
import { usePrefs } from '../prefs'

/** The day you are looking at, always on one line. Press it to go back to today. */
export function DateTitle({ date, onPress }: { date: string; onPress: () => void }) {
  const { language } = usePrefs()
  const desktop = useMediaQuery(DESKTOP_QUERY)

  return (
    <h1>
      <button onClick={onPress}>{formatDayTitle(date, language, !desktop)}</button>
    </h1>
  )
}

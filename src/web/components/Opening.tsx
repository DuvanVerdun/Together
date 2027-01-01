import { useEffect, useState } from 'react'
import { FADE_MS, LOGO_MS, OPENING_MS } from '../../shared/opening'
import { Logo } from '../Logo'
import { usePrefs } from '../prefs'

interface Props {
  /** The app underneath knows who is signed in. */
  ready: boolean
  offline: boolean
  onRetry: () => void
  onDone: () => void
}

/** The loading screen: the logo alone, then the name under it. Covers the app until it is ready. */
export function Opening({ ready, offline, onRetry, onDone }: Props) {
  const { t } = usePrefs()
  const [named, setNamed] = useState(false)
  const [played, setPlayed] = useState(false)
  const leaving = played && ready

  useEffect(() => {
    const timers = [
      setTimeout(() => setNamed(true), LOGO_MS),
      setTimeout(() => setPlayed(true), OPENING_MS),
    ]
    return () => timers.forEach(clearTimeout)
  }, [])

  useEffect(() => {
    if (!leaving) return
    const timer = setTimeout(onDone, FADE_MS)
    return () => clearTimeout(timer)
  }, [leaving, onDone])

  return (
    <div className="opening" data-step={leaving ? 'leaving' : named ? 'named' : 'logo'}>
      <Logo className="opening-logo" />
      <h1 className="opening-name">Together</h1>
      {played && offline && (
        <div className="opening-offline" role="alert">
          <p>{t.noConnection}</p>
          <button onClick={onRetry}>{t.retry}</button>
        </div>
      )}
    </div>
  )
}

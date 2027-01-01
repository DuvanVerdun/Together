import { useCallback, useEffect, useState } from 'react'
import { ApiError, type Session } from '../client/api'
import { Login } from './components/Login'
import { Opening } from './components/Opening'
import { Shell } from './components/Shell'
import { api } from './platform'
import { usePrefs } from './prefs'

/** `undefined` while checking, `null` when signed out. */
type SessionState = Session | null | undefined

export function App() {
  const { setDefaultColor } = usePrefs()
  const [session, setSession] = useState<SessionState>(undefined)
  const [offline, setOffline] = useState(false)
  const [opening, setOpening] = useState(true)
  const finishOpening = useCallback(() => setOpening(false), [])

  const check = useCallback(() => {
    setOffline(false)
    api.session().then(
      (found) => {
        setDefaultColor(found.me.defaultColor)
        setSession(found)
      },
      (cause) => {
        if (cause instanceof ApiError && cause.status === 401) setSession(null)
        else setOffline(true)
      },
    )
  }, [setDefaultColor])

  useEffect(() => {
    api.setSignedOutHandler(() => setSession(null))
    check()
  }, [check])

  return (
    <>
      {/* The app loads under the cover, so it is ready when the cover goes. */}
      <div className="app" inert={opening}>
        {session && (
          <Shell session={session} covered={opening} onSignedOut={() => setSession(null)} />
        )}
        {session === null && <Login onSignedIn={check} />}
      </div>
      {opening && (
        <Opening
          ready={session !== undefined}
          offline={offline}
          onRetry={check}
          onDone={finishOpening}
        />
      )}
    </>
  )
}

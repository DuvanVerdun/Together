import { useCallback, useEffect, useState } from 'react'
import { api, ApiError, setSignedOutHandler, type Session } from './api'
import { Login } from './components/Login'
import { Shell } from './components/Shell'
import { Logo } from './Logo'
import { usePrefs } from './prefs'

/** `undefined` while checking, `null` when signed out. */
type SessionState = Session | null | undefined

export function App() {
  const { t, setDefaultColor } = usePrefs()
  const [session, setSession] = useState<SessionState>(undefined)
  const [offline, setOffline] = useState(false)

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
    setSignedOutHandler(() => setSession(null))
    check()
  }, [check])

  if (session) return <Shell session={session} onSignedOut={() => setSession(null)} />
  if (session === null) return <Login onSignedIn={check} />
  return (
    <div className="splash">
      <h1 className="brand">
        <Logo className="logo" />
        Together
      </h1>
      {offline ? (
        <>
          <p>{t.noConnection}</p>
          <button onClick={check}>{t.retry}</button>
        </>
      ) : (
        <p className="muted">{t.loading}</p>
      )}
    </div>
  )
}

import { useCallback, useEffect, useState } from 'react'
import { api, ApiError, setSignedOutHandler, type Session } from './api'
import { Login } from './components/Login'
import { Shell } from './components/Shell'
import { usePrefs } from './prefs'

// undefined: still checking. null: signed out.
type SessionState = Session | null | undefined

export function App() {
  const { t, setDefaultTheme } = usePrefs()
  const [session, setSession] = useState<SessionState>(undefined)
  const [offline, setOffline] = useState(false)

  const check = useCallback(() => {
    setOffline(false)
    api.session().then(
      (found) => {
        setDefaultTheme(found.me.defaultTheme)
        setSession(found)
      },
      (cause) => {
        if (cause instanceof ApiError && cause.status === 401) setSession(null)
        else setOffline(true)
      },
    )
  }, [setDefaultTheme])

  useEffect(() => {
    setSignedOutHandler(() => setSession(null))
    check()
  }, [check])

  if (session) return <Shell session={session} onSignedOut={() => setSession(null)} />
  if (session === null) return <Login onSignedIn={check} />
  return (
    <div className="splash">
      <h1 className="brand">AccPal</h1>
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

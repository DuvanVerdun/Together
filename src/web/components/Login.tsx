import { useEffect, useState, type FormEvent } from 'react'
import type { PublicUser } from '../../shared/day'
import { api, ApiError } from '../api'
import { usePrefs } from '../prefs'
import { Controls } from './Controls'

const LAST_USER_KEY = 'accpal.user'

export function Login({ onSignedIn }: { onSignedIn: () => void }) {
  const { t } = usePrefs()
  const [users, setUsers] = useState<PublicUser[]>([])
  const [userId, setUserId] = useState(() => localStorage.getItem(LAST_USER_KEY))
  const [password, setPassword] = useState('')
  const [error, setError] = useState<'wrongPassword' | 'tooManyAttempts' | 'noConnection' | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api.users().then(setUsers, () => setError('noConnection'))
  }, [])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!userId || !password) return
    setBusy(true)
    setError(null)
    try {
      await api.login(userId, password)
      localStorage.setItem(LAST_USER_KEY, userId)
      onSignedIn()
    } catch (cause) {
      const status = cause instanceof ApiError ? cause.status : 0
      setError(status === 401 ? 'wrongPassword' : status === 429 ? 'tooManyAttempts' : 'noConnection')
      setBusy(false)
    }
  }

  return (
    <main className="login">
      <div className="login-controls">
        <Controls />
      </div>
      <form className="login-box" onSubmit={submit}>
        <h1 className="brand">AccPal</h1>
        <p className="muted">{t.tagline}</p>
        <p>{t.whoAreYou}</p>
        <div className="people">
          {users.map((user) => (
            <button
              type="button"
              key={user.id}
              className="person"
              aria-pressed={user.id === userId}
              onClick={() => {
                setUserId(user.id)
                setError(null)
              }}
            >
              <span className="avatar" aria-hidden>
                {user.name.charAt(0).toUpperCase()}
              </span>
              {user.name}
            </button>
          ))}
        </div>
        {/* Helps password managers remember which person this password belongs to. */}
        <input type="text" name="username" autoComplete="username" value={userId ?? ''} readOnly hidden />
        <input
          type="password"
          className="text-input"
          aria-label={t.password}
          placeholder={t.password}
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button className="primary" disabled={busy || !userId || !password}>
          {t.signIn}
        </button>
        {error && (
          <p className="error" role="alert">
            {t[error]}
          </p>
        )}
      </form>
    </main>
  )
}

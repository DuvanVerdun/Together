import { useEffect, useState, type FormEvent } from 'react'
import { loginProblem } from '../../client/api'
import type { PublicUser } from '../../shared/day'
import { AVATARS } from '../avatars'
import { Logo } from '../Logo'
import { api } from '../platform'
import { usePrefs } from '../prefs'
import { SettingsMenu } from './SettingsMenu'
import './layout.css'

const LAST_USER_KEY = 'together.user'

export function Login({ onSignedIn }: { onSignedIn: () => void }) {
  const { t } = usePrefs()
  const [users, setUsers] = useState<PublicUser[]>([])
  const [userId, setUserId] = useState(() => localStorage.getItem(LAST_USER_KEY))
  const [password, setPassword] = useState('')
  const [error, setError] = useState<ReturnType<typeof loginProblem> | null>(null)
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
      setError(loginProblem(cause))
      setBusy(false)
    }
  }

  return (
    <main className="login">
      <div className="login-settings">
        <SettingsMenu />
      </div>
      <form className="login-box" onSubmit={submit}>
        <h1 className="brand">
          <Logo className="logo" />
          Together
        </h1>
        <div className="who" role="group" aria-label={t.whoAreYou}>
          {users.map((user) => (
            <button
              type="button"
              key={user.id}
              aria-pressed={user.id === userId}
              onClick={() => {
                setUserId(user.id)
                setError(null)
              }}
            >
              <img className="avatar" src={AVATARS[user.id]} alt="" />
              {user.name}
            </button>
          ))}
        </div>
        <input
          type="text"
          name="username"
          autoComplete="username"
          value={userId ?? ''}
          readOnly
          hidden
        />
        <input
          type="password"
          className="field"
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

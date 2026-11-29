import { useState } from 'react'
import { api, type Session } from '../api'
import { Dashboard } from '../dashboard/Dashboard'
import { useMediaQuery, useToday } from '../hooks'
import { usePrefs } from '../prefs'
import { useDays } from '../useDays'
import { Controls } from './Controls'
import { DayView } from './DayView'
import { PartnerPeek } from './PartnerPeek'

export const DESKTOP_QUERY = '(min-width: 900px)'

/** The signed-in app: picks the desktop or mobile layout. */
export function Shell({ session, onSignedOut }: { session: Session; onSignedOut: () => void }) {
  const { t } = usePrefs()
  const today = useToday()
  const desktop = useMediaQuery(DESKTOP_QUERY)
  const [viewing, setViewing] = useState<'me' | 'partner'>('me')
  const [tab, setTab] = useState<'today' | 'dashboard'>('today')
  // null follows "today", even when the day changes.
  const [picked, setPicked] = useState<string | null>(null)
  const date = picked ?? today

  const mine = useDays(session.me.id, today)
  const theirs = useDays(session.partner.id, today)
  const readOnly = viewing === 'partner'
  const owner = readOnly ? session.partner : session.me
  const history = readOnly ? theirs : mine

  async function signOut() {
    await api.logout()
    onSignedOut()
  }

  const switcher = (
    <div className="segmented" role="group" aria-label={t.person}>
      <button aria-pressed={!readOnly} onClick={() => setViewing('me')}>
        {t.me}
      </button>
      <button aria-pressed={readOnly} onClick={() => setViewing('partner')}>
        {session.partner.name}
      </button>
    </div>
  )

  const peek = !readOnly && theirs.state === 'ready' && (
    <PartnerPeek
      partner={session.partner}
      days={theirs.days}
      date={date}
      onOpen={() => setViewing('partner')}
    />
  )

  // Nothing can be edited before the saved data has arrived.
  const content = (view: () => React.ReactNode) => {
    if (history.state === 'ready') return view()
    if (history.state === 'loading') return <p className="muted">{t.loading}</p>
    return (
      <div>
        <p className="error">{t.noConnection}</p>
        <button onClick={history.reload}>{t.retry}</button>
      </div>
    )
  }

  const dayView = (extra?: React.ReactNode) =>
    content(() => (
      <DayView
        owner={owner}
        history={history}
        readOnly={readOnly}
        date={date}
        today={today}
        onDateChange={(next) => setPicked(next === today ? null : next)}
      >
        {extra}
      </DayView>
    ))

  const dashboard = content(() => <Dashboard key={owner.id} days={history.days} today={today} />)

  const toast = mine.status !== 'idle' && (
    <p className="toast" role="status" data-status={mine.status}>
      {mine.status === 'saving' ? t.saving : mine.status === 'saved' ? t.saved : t.saveError}
    </p>
  )

  if (desktop) {
    return (
      <div className="desktop">
        <aside className="sidebar">
          <h1 className="brand">AccPal</h1>
          {switcher}
          {peek}
          <Controls onSignOut={signOut} />
        </aside>
        <main className="panes">
          <div>{dayView()}</div>
          <div>{dashboard}</div>
        </main>
        {toast}
      </div>
    )
  }

  return (
    <div className="mobile">
      <header className="topbar">
        <h1 className="brand">AccPal</h1>
        <Controls onSignOut={signOut} />
      </header>
      {switcher}
      <main>{tab === 'today' ? dayView(peek) : dashboard}</main>
      <nav className="tabs">
        <button aria-pressed={tab === 'today'} onClick={() => setTab('today')}>
          <span aria-hidden>✅</span>
          {t.today}
        </button>
        <button aria-pressed={tab === 'dashboard'} onClick={() => setTab('dashboard')}>
          <span aria-hidden>📊</span>
          {t.dashboard}
        </button>
      </nav>
      {toast}
    </div>
  )
}

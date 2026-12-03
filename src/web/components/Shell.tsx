import { useState, type ReactNode } from 'react'
import { api, type Session } from '../api'
import { BehaviorScreen } from '../behavior/BehaviorScreen'
import { Celebration } from '../celebration/Celebration'
import { useCelebration } from '../celebration/useCelebration'
import { SCREENS, useMediaQuery, useScreen, useToday } from '../hooks'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import { Summary } from '../summary/Summary'
import { useDays } from '../useDays'
import { useWork } from '../useWork'
import { DayView } from './DayView'
import { People } from './People'
import { Settings, SettingsMenu } from './Settings'
import './layout.css'

export const DESKTOP_QUERY = '(min-width: 900px)'

/** The signed-in app: two screens, in a desktop or mobile layout. */
export function Shell({ session, onSignedOut }: { session: Session; onSignedOut: () => void }) {
  const { t } = usePrefs()
  const today = useToday()
  const desktop = useMediaQuery(DESKTOP_QUERY)
  const [screen, setScreen] = useScreen()
  const [viewing, setViewing] = useState(session.me.id)
  // null follows "today", even when the day changes.
  const [picked, setPicked] = useState<string | null>(null)
  const date = picked ?? today

  const work = useWork()
  const mine = useDays(session.me.id, today, work.links?.[session.me.id]?.sessions)
  const theirs = useDays(session.partner.id, today, work.links?.[session.partner.id]?.sessions)
  const readOnly = viewing === session.partner.id
  const owner = readOnly ? session.partner : session.me
  const history = readOnly ? theirs : mine
  const celebration = useCelebration(session.me.id, mine.days, today)

  async function signOut() {
    await api.logout()
    onSignedOut()
  }

  const people = (
    <People
      people={[
        { user: session.me, history: mine },
        { user: session.partner, history: theirs },
      ]}
      selected={viewing}
      date={screen === 'today' ? date : today}
      today={today}
      onSelect={setViewing}
    />
  )

  const navigation = SCREENS.map((name) => (
    <button
      key={name}
      aria-current={screen === name ? 'page' : undefined}
      onClick={() => setScreen(name)}
    >
      <Icon name={name} />
      {t[name]}
    </button>
  ))

  // Nothing can be edited before the saved data has arrived.
  let content: ReactNode
  if (screen === 'behavior') {
    // The skills load on their own; a new key per person starts from a clean screen.
    content = <BehaviorScreen key={owner.id} owner={owner} readOnly={readOnly} />
  } else if (history.state === 'loading') {
    content = <p className="muted">{t.loading}</p>
  } else if (history.state === 'error') {
    content = (
      <div>
        <p className="error">{t.noConnection}</p>
        <button onClick={history.reload}>{t.retry}</button>
      </div>
    )
  } else if (screen === 'today') {
    content = (
      <DayView
        owner={owner}
        partner={session.partner}
        history={history}
        work={work}
        readOnly={readOnly}
        date={date}
        today={today}
        onDateChange={(next) => setPicked(next === today ? null : next)}
      />
    )
  } else {
    content = <Summary key={owner.id} name={owner.name} days={history.days} today={today} />
  }

  // What floats above either layout. Success is silent (the screen already shows the
  // change), except for the one worth celebrating.
  const overlays = (
    <>
      {(mine.failed || theirs.failed) && (
        <p className="toast" role="alert">
          {t.saveError}
        </p>
      )}
      {celebration.celebrating && <Celebration onDone={celebration.finish} />}
    </>
  )

  if (desktop) {
    return (
      <div className="desktop">
        <aside className="sidebar">
          <p className="brand">AccPal</p>
          <nav className="side-nav">{navigation}</nav>
          {people}
          <Settings onSignOut={signOut} />
        </aside>
        <main className="screen" data-screen={screen}>
          {content}
        </main>
        {overlays}
      </div>
    )
  }

  return (
    <div className="mobile">
      <header className="topbar">
        {people}
        <SettingsMenu onSignOut={signOut} />
      </header>
      <main className="screen" data-screen={screen}>
        {content}
      </main>
      <nav className="tabs">{navigation}</nav>
      {overlays}
    </div>
  )
}

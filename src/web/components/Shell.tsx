import { useState, type ReactNode } from 'react'
import type { Session } from '../../client/api'
import { useToday } from '../../client/platform'
import { SCREENS } from '../../client/screens'
import type { Person } from '../../client/useDays'
import { useHistories } from '../../client/useHistories'
import { dayOn } from '../../shared/stats'
import { MINUTES_PER_DAY } from '../../shared/time'
import { Celebration } from '../celebration/Celebration'
import { useCelebration } from '../celebration/useCelebration'
import { DESKTOP_QUERY, useMediaQuery, useScreen } from '../hooks'
import { Icon } from '../Icon'
import { Logo } from '../Logo'
import { api, platform } from '../platform'
import { usePrefs } from '../prefs'
import { Summary } from '../summary/Summary'
import { useMeditation } from '../useMeditation'
import { DayView } from './DayView'
import { Duo } from './Duo'
import { JournalView } from './JournalView'
import { People } from './People'
import { SettingsView } from './SettingsView'
import './layout.css'

interface Props {
  session: Session
  /** The loading screen is still on top: a celebration waits for it. */
  covered: boolean
  onSignedOut: () => void
}

/** The signed-in app: four screens, in a desktop or mobile layout. */
export function Shell({ session, covered, onSignedOut }: Props) {
  const { t } = usePrefs()
  const today = useToday(platform)
  const desktop = useMediaQuery(DESKTOP_QUERY)
  const [screen, setScreen] = useScreen()
  const [signOutFailed, setSignOutFailed] = useState(false)
  const histories = useHistories(platform, session, today)
  const { work, mine, theirs, readOnly, owner, shown, date } = histories
  const people: [Person, Person] = [
    { user: session.me, history: mine },
    { user: session.partner, history: theirs },
  ]
  const celebration = useCelebration(session.me.id, mine.days, today)
  const meditation = useMeditation(session.me.id, mine.state === 'ready', (day, minutes) =>
    mine.save(day, {
      meditationMin: Math.min(MINUTES_PER_DAY, dayOn(mine.days, day).meditationMin + minutes),
    }),
  )

  const problem = signOutFailed ? 'noConnection' : histories.problem

  async function signOut() {
    setSignOutFailed(false)
    try {
      await api.logout()
      onSignedOut()
    } catch {
      setSignOutFailed(true)
    }
  }

  const sidebarPeople = (
    <People
      people={people}
      selected={histories.viewing}
      date={screen === 'today' ? date : today}
      today={today}
      onSelect={histories.setViewing}
    />
  )

  const navigation = SCREENS.map((name) => (
    <button
      key={name}
      aria-label={t[name]}
      title={desktop ? undefined : t[name]}
      aria-current={screen === name ? 'page' : undefined}
      onClick={() => setScreen(name)}
    >
      <Icon name={name} />
      {desktop && t[name]}
    </button>
  ))

  let content: ReactNode
  if (screen === 'settings') {
    content = <SettingsView me={session.me} onSignOut={signOut} />
  } else if (shown.state === 'loading') {
    content = <p className="muted">{t.loading}</p>
  } else if (shown.state === 'error') {
    content = (
      <div>
        <p className="error">{t.noConnection}</p>
        <button onClick={shown.reload}>{t.retry}</button>
      </div>
    )
  } else if (screen === 'today') {
    content = (
      <DayView
        owner={owner}
        partner={session.partner}
        history={shown}
        work={work}
        meditation={meditation}
        readOnly={readOnly}
        date={date}
        today={today}
        onDateChange={histories.setDate}
      />
    )
  } else if (screen === 'journal') {
    content = (
      <JournalView
        owner={owner}
        history={shown}
        readOnly={readOnly}
        date={date}
        today={today}
        onDateChange={histories.setDate}
      />
    )
  } else {
    content = (
      <Summary
        days={shown.days}
        partner={histories.other.days}
        sessions={work.links?.[owner.id]?.sessions ?? []}
        today={today}
      />
    )
  }

  const overlays = (
    <>
      {problem && (
        <p className="toast" role="alert">
          {t[problem]}
        </p>
      )}
      {celebration.celebrating && !covered && <Celebration onDone={celebration.finish} />}
    </>
  )

  if (desktop) {
    return (
      <div className="desktop">
        <aside className="sidebar">
          <p className="brand">
            <Logo className="logo" />
            Together
          </p>
          <nav className="side-nav">{navigation}</nav>
          {sidebarPeople}
        </aside>
        <main
          className={screen === 'summary' ? 'screen slim-scroll' : 'screen'}
          data-screen={screen}
          aria-label={t[screen]}
        >
          {content}
        </main>
        {overlays}
      </div>
    )
  }

  return (
    <div className="mobile">
      <header className="topbar">
        <p className="brand">
          <Logo className="logo" />
          Together
        </p>
        <Duo
          people={people}
          selected={histories.viewing}
          today={today}
          onSelect={histories.setViewing}
        />
      </header>
      <main className="screen" data-screen={screen} aria-label={t[screen]}>
        {content}
      </main>
      <nav className="tabs">{navigation}</nav>
      {overlays}
    </div>
  )
}

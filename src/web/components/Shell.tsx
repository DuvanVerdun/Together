import { useState, type ReactNode } from 'react'
import { api, type Session } from '../api'
import { MINUTES_PER_DAY } from '../../shared/time'
import { dayOn } from '../../shared/stats'
import { Celebration } from '../celebration/Celebration'
import { useCelebration } from '../celebration/useCelebration'
import { DESKTOP_QUERY, SCREENS, useMediaQuery, useScreen, useToday } from '../hooks'
import { Icon } from '../Icon'
import { Logo } from '../Logo'
import { usePrefs } from '../prefs'
import { Summary } from '../summary/Summary'
import { useDays } from '../useDays'
import { useMeditation } from '../useMeditation'
import { useWork } from '../useWork'
import { DayView } from './DayView'
import { JournalView } from './JournalView'
import { Duo } from './Duo'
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
  const today = useToday()
  const desktop = useMediaQuery(DESKTOP_QUERY)
  const [screen, setScreen] = useScreen()
  const [viewing, setViewing] = useState(session.me.id)
  /** `null` follows today, even when the day changes. */
  const [picked, setPicked] = useState<string | null>(null)
  const date = picked ?? today

  const work = useWork()
  const mine = useDays(session.me.id, today, work.links?.[session.me.id]?.sessions)
  const theirs = useDays(session.partner.id, today, work.links?.[session.partner.id]?.sessions)
  const readOnly = viewing === session.partner.id
  const owner = readOnly ? session.partner : session.me
  const history = readOnly ? theirs : mine
  const celebration = useCelebration(session.me.id, mine.days, today)
  const meditation = useMeditation(
    session.me.id,
    mine.state === 'ready',
    (day, minutes) =>
      mine.save(day, {
        meditationMin: Math.min(MINUTES_PER_DAY, dayOn(mine.days, day).meditationMin + minutes),
      }),
  )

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
        meditation={meditation}
        readOnly={readOnly}
        date={date}
        today={today}
        onDateChange={(next) => setPicked(next === today ? null : next)}
      />
    )
  } else if (screen === 'journal') {
    content = (
      <JournalView
        owner={owner}
        history={history}
        readOnly={readOnly}
        date={date}
        today={today}
        onDateChange={(next) => setPicked(next === today ? null : next)}
      />
    )
  } else {
    content = (
      <Summary
        days={history.days}
        partner={(readOnly ? mine : theirs).days}
        sessions={work.links?.[owner.id]?.sessions ?? []}
        today={today}
      />
    )
  }

  const overlays = (
    <>
      {(mine.failed || theirs.failed) && (
        <p className="toast" role="alert">
          {t.saveError}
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
          {people}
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
          people={[
            { user: session.me, history: mine },
            { user: session.partner, history: theirs },
          ]}
          selected={viewing}
          today={today}
          onSelect={setViewing}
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

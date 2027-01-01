import type { Session } from '@client/api'
import { useToday } from '@client/platform'
import type { Person } from '@client/useDays'
import { useHistories } from '@client/useHistories'
import { dayOn } from '@shared/stats'
import { MINUTES_PER_DAY } from '@shared/time'
import { BlurTargetView } from 'expo-blur'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { KeyboardAvoidingView, ScrollView, View, type HostInstance } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Celebration } from '../celebration/Celebration'
import { useCelebration } from '../celebration/useCelebration'
import { useKeyboardOpen, useScreen } from '../hooks'
import { registerPush, unregisterPush } from '../notifications'
import { api, platform } from '../platform'
import { usePrefs } from '../prefs'
import { Summary } from '../summary/Summary'
import { Primary, Text } from '../ui'
import { useMeditation } from '../useMeditation'
import { Wash } from '../Wash'
import { DayView } from './DayView'
import { Header, HEADER_HEIGHT } from './Header'
import { JournalView } from './JournalView'
import { SettingsView } from './SettingsView'
import { BAR_HEIGHT, TabBar } from './TabBar'
import { Toast } from './Toast'

/** How far the bar sits from the bottom. */
const BAR_GAP = 12

interface Props {
  session: Session
  /** The loading screen is still on top: a celebration waits for it. */
  covered: boolean
  onSignedOut: () => void
}

/** The signed-in app: four screens, the two of you on top and a floating bar below. */
export function Shell({ session, covered, onSignedOut }: Props) {
  const { t, theme, language } = usePrefs()
  const insets = useSafeAreaInsets()
  const keyboardOpen = useKeyboardOpen()
  const blurTarget = useRef<HostInstance>(null)
  const barBottom = insets.bottom + BAR_GAP
  const today = useToday(platform)
  const [screen, setScreen] = useScreen()
  const [signOutFailed, setSignOutFailed] = useState(false)
  const histories = useHistories(platform, session, today)
  const { work, mine, theirs, readOnly, owner, shown, date } = histories
  const people: [Person, Person] = [
    { user: session.me, history: mine },
    { user: session.partner, history: theirs },
  ]
  const celebration = useCelebration(session.me.id, mine.days, today)
  const meditation = useMeditation(
    session.me.id,
    mine.state === 'ready',
    t.timer.done,
    (day, minutes) =>
      mine.save(day, {
        meditationMin: Math.min(MINUTES_PER_DAY, dayOn(mine.days, day).meditationMin + minutes),
      }),
  )

  useEffect(() => {
    void registerPush(language)
  }, [language])

  const problem = signOutFailed ? 'noConnection' : histories.problem

  async function signOut() {
    setSignOutFailed(false)
    try {
      await unregisterPush()
      await api.logout()
      onSignedOut()
    } catch {
      setSignOutFailed(true)
    }
  }

  let content: ReactNode
  if (screen === 'settings') {
    content = <SettingsView me={session.me} onSignOut={signOut} />
  } else if (shown.state === 'loading') {
    content = <Text tone="muted">{t.loading}</Text>
  } else if (shown.state === 'error') {
    content = (
      <View style={{ gap: 12, alignItems: 'flex-start' }}>
        <Text tone="error">{t.noConnection}</Text>
        <Primary label={t.retry} onPress={shown.reload} />
      </View>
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

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <BlurTargetView ref={blurTarget} style={{ flex: 1, backgroundColor: theme.bg }}>
        <Wash />
        <ScrollView
          key={screen}
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingHorizontal: 14,
            paddingTop: insets.top + HEADER_HEIGHT + 10,
            paddingBottom: barBottom + BAR_HEIGHT + 20,
          }}
        >
          {content}
        </ScrollView>
      </BlurTargetView>
      <Header
        blurTarget={blurTarget}
        top={insets.top}
        people={people}
        selected={histories.viewing}
        today={today}
        onSelect={histories.setViewing}
      />
      {!keyboardOpen && (
        <TabBar blurTarget={blurTarget} bottom={barBottom} screen={screen} onSelect={setScreen} />
      )}
      {problem && <Toast bottom={barBottom + BAR_HEIGHT + 12}>{t[problem]}</Toast>}
      {celebration.celebrating && !covered && <Celebration onDone={celebration.finish} />}
    </KeyboardAvoidingView>
  )
}

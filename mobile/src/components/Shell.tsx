import { useEffect, useRef, useState, type ReactNode } from 'react'
import { KeyboardAvoidingView, ScrollView, View, type HostInstance } from 'react-native'
import { BlurTargetView, BlurView } from 'expo-blur'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { api, type Session } from '../api'
import { MINUTES_PER_DAY } from '@shared/time'
import { dayOn } from '@shared/stats'
import { Celebration } from '../celebration/Celebration'
import { useCelebration } from '../celebration/useCelebration'
import { SCREENS, useKeyboardOpen, useScreen, useToday } from '../hooks'
import { Icon } from '../Icon'
import { registerPush, unregisterPush } from '../notifications'
import { usePrefs } from '../prefs'
import { Summary } from '../summary/Summary'
import { Primary, Tap, Text } from '../ui'
import { Wash } from '../Wash'
import { useDays } from '../useDays'
import { useMeditation } from '../useMeditation'
import { useWork } from '../useWork'
import { DayView } from './DayView'
import { JournalView } from './JournalView'
import { Header, HEADER_HEIGHT } from './Header'

const BAR_HEIGHT = 60

/** The signed-in app: three screens, the two of you on top and the tabs below. */
export function Shell({ session, onSignedOut }: { session: Session; onSignedOut: () => void }) {
  const { t, theme, language } = usePrefs()
  const insets = useSafeAreaInsets()
  const keyboardOpen = useKeyboardOpen()
  const blurTarget = useRef<HostInstance>(null)
  const barHeight = BAR_HEIGHT + insets.bottom
  const today = useToday()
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
    t.timer.done,
    (day, minutes) =>
      mine.save(day, {
        meditationMin: Math.min(MINUTES_PER_DAY, dayOn(mine.days, day).meditationMin + minutes),
      }),
  )

  useEffect(() => {
    registerPush(language)
  }, [language])

  async function signOut() {
    await unregisterPush()
    await api.logout().catch(() => {})
    onSignedOut()
  }

  let content: ReactNode
  if (history.state === 'loading') {
    content = <Text tone="muted">{t.loading}</Text>
  } else if (history.state === 'error') {
    content = (
      <View style={{ gap: 12, alignItems: 'flex-start' }}>
        <Text tone="error">{t.noConnection}</Text>
        <Primary label={t.retry} onPress={history.reload} />
      </View>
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
        name={owner.name}
        days={history.days}
        partner={(readOnly ? mine : theirs).days}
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
          contentContainerStyle={{ paddingHorizontal: 14, paddingTop: insets.top + HEADER_HEIGHT + 10, paddingBottom: barHeight + 24 }}
        >
          {content}
        </ScrollView>
      </BlurTargetView>
      <Header
        blurTarget={blurTarget}
        top={insets.top}
        people={[
          { user: session.me, history: mine },
          { user: session.partner, history: theirs },
        ]}
        selected={viewing}
        today={today}
        onSelect={setViewing}
        onSignOut={signOut}
      />
      {!keyboardOpen && (
        <BlurView
          blurTarget={blurTarget}
          blurMethod="dimezisBlurView"
          tint={theme.mode === 'dark' ? 'dark' : 'default'}
          intensity={10}
          blurReductionFactor={0.5}
          style={{ position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', paddingBottom: insets.bottom }}
        >
          {SCREENS.map((name) => {
            const current = screen === name
            return (
              <Tap
                key={name}
                accessibilityRole="tab"
                accessibilityState={{ selected: current }}
                onPress={() => setScreen(name)}
                style={{ flex: 1, minHeight: BAR_HEIGHT, alignItems: 'center', justifyContent: 'center', gap: 2 }}
              >
                <Icon name={name} color={current ? theme.accent : theme.muted} />
                <Text size={11} weight={500} tone={current ? 'accent' : 'muted'}>
                  {t[name]}
                </Text>
              </Tap>
            )
          })}
        </BlurView>
      )}
      {(mine.failed || theirs.failed) && (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', left: 0, right: 0, bottom: barHeight + 20, alignItems: 'center' }}
        >
          <View accessibilityRole="alert" style={{ paddingHorizontal: 18, paddingVertical: 10, borderRadius: 999, backgroundColor: theme.error }}>
            <Text size={13} weight={600} style={{ color: theme.bg }}>
              {t.saveError}
            </Text>
          </View>
        </View>
      )}
      {celebration.celebrating && <Celebration onDone={celebration.finish} />}
    </KeyboardAvoidingView>
  )
}

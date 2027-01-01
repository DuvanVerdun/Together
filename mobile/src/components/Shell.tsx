import { useEffect, useRef, useState, type ReactNode } from 'react'
import { KeyboardAvoidingView, ScrollView, StyleSheet, View, type HostInstance } from 'react-native'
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
import { tint } from '../theme'
import { Primary, Tap, Text } from '../ui'
import { Wash } from '../Wash'
import { useDays } from '../useDays'
import { useMeditation } from '../useMeditation'
import { useWork } from '../useWork'
import { DayView } from './DayView'
import { JournalView } from './JournalView'
import { SettingsView } from './SettingsView'
import { Header, HEADER_HEIGHT } from './Header'

/** The floating bar: how tall it is, how wide each icon is and how far it sits from the bottom. */
const BAR_HEIGHT = 56
const BAR_ITEM = 72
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
  const barTop = barBottom + BAR_HEIGHT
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
  if (screen === 'settings') {
    content = <SettingsView me={session.me} onSignOut={signOut} />
  } else if (history.state === 'loading') {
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
          contentContainerStyle={{
            paddingHorizontal: 14,
            paddingTop: insets.top + HEADER_HEIGHT + 10,
            paddingBottom: barTop + 20,
          }}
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
      />
      {!keyboardOpen && (
        <View
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: barBottom,
            alignItems: 'center',
          }}
        >
          <BlurView
            blurTarget={blurTarget}
            blurMethod="dimezisBlurView"
            tint={theme.mode === 'dark' ? 'dark' : 'default'}
            intensity={5}
            blurReductionFactor={0.5}
            style={{
              flexDirection: 'row',
              height: BAR_HEIGHT,
              padding: 4,
              overflow: 'hidden',
              borderRadius: BAR_HEIGHT / 2,
              borderWidth: 1,
              borderColor: theme.line,
            }}
          >
            <View
              style={[
                StyleSheet.absoluteFill,
                {
                  backgroundColor:
                    theme.mode === 'dark' ? tint('#302e32', 0.35) : tint(theme.bg, 0.35),
                },
              ]}
            />
            {SCREENS.map((name) => {
              const current = screen === name
              return (
                <Tap
                  key={name}
                  accessibilityRole="tab"
                  accessibilityLabel={t[name]}
                  accessibilityState={{ selected: current }}
                  onPress={() => setScreen(name)}
                  style={{
                    width: BAR_ITEM,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: BAR_HEIGHT / 2,
                    backgroundColor: current ? theme.line : undefined,
                  }}
                >
                  <Icon name={name} size={24} color={current ? theme.accent : theme.muted} />
                </Tap>
              )
            })}
          </BlurView>
        </View>
      )}
      {(mine.failed || theirs.failed) && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: barTop + 12,
            alignItems: 'center',
          }}
        >
          <View
            accessibilityRole="alert"
            style={{
              paddingHorizontal: 18,
              paddingVertical: 10,
              borderRadius: 999,
              backgroundColor: theme.error,
            }}
          >
            <Text size={13} weight={600} style={{ color: theme.bg }}>
              {t.saveError}
            </Text>
          </View>
        </View>
      )}
      {celebration.celebrating && !covered && <Celebration onDone={celebration.finish} />}
    </KeyboardAvoidingView>
  )
}

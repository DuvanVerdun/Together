import { HABITS } from '@shared/day'
import { useEffect } from 'react'
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  useAnimatedValue,
  Vibration,
  View,
} from 'react-native'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import { tint } from '../theme'
import { Text } from '../ui'

export const CELEBRATION_MS = 3200
/** When the star lands. */
export const STAR_MS = 1000
/** When everything has landed, just before it fades. Shown still with reduced motion. */
const SETTLED_MS = 2700
const SPARKS = 16
const BURST = 260
const STEPS = 24

type Ease = (value: number) => number
const linear: Ease = (value) => value
const swoop = Easing.bezier(0.2, 0.8, 0.2, 1)

/** A value over time on the shared clock: holds the first value, then plays, then holds the last. */
function sample<T extends number | string>(
  clock: Animated.Value,
  start: number,
  duration: number,
  ease: Ease,
  at: (progress: number) => T,
): Animated.AnimatedInterpolation<T> {
  const inputRange: number[] = []
  const outputRange: T[] = []
  if (start > 0) {
    inputRange.push(0)
    outputRange.push(at(0))
  }
  for (let step = 0; step <= STEPS; step++) {
    inputRange.push(start + (duration * step) / STEPS)
    outputRange.push(at(ease(step / STEPS)))
  }
  return clock.interpolate({ inputRange, outputRange, extrapolate: 'clamp' })
}

const track = (
  clock: Animated.Value,
  start: number,
  duration: number,
  ease: Ease,
  at: (progress: number) => number,
) => sample(clock, start, duration, ease, at)

const trackDegrees = (
  clock: Animated.Value,
  start: number,
  duration: number,
  ease: Ease,
  at: (progress: number) => number,
) => sample(clock, start, duration, ease, (progress) => `${at(progress)}deg`)

const between = (from: number, to: number, progress: number) => from + (to - from) * progress
const at = (turn: number, reach: number) => ({
  x: Math.sin((turn * Math.PI) / 180) * reach,
  y: -Math.cos((turn * Math.PI) / 180) * reach,
})

/** The keyframes of a habit icon flying in, circling and sinking into the star. */
function gather(progress: number) {
  const frames: [number, number, number, number, number][] = [
    [0, 60, 0, 0.3, 0],
    [0.3, 104, 0, 1.15, 1],
    [0.5, 100, 24, 1, 1],
    [1, 0, 160, 0.4, 0],
  ]
  const next = frames.findIndex(([when]) => when >= progress)
  const [t1, r1, a1, s1, o1] = frames[Math.max(next - 1, 0)]!
  const [t2, r2, a2, s2, o2] = frames[Math.max(next, 1)]!
  const local = (progress - t1) / (t2 - t1)
  return {
    reach: between(r1, r2, local),
    angle: between(a1, a2, local),
    scale: between(s1, s2, local),
    opacity: between(o1, o2, local),
  }
}

/** Shown when all habits are done. Tap to skip. */
export function Celebration({ onDone }: { onDone: () => void }) {
  const { t, theme, reducedMotion } = usePrefs()
  const clock = useAnimatedValue(reducedMotion ? SETTLED_MS : 0)

  useEffect(() => {
    if (!reducedMotion) {
      Animated.timing(clock, {
        toValue: CELEBRATION_MS,
        duration: CELEBRATION_MS,
        easing: Easing.linear,
        useNativeDriver: true,
      }).start()
    }
    const buzz = setTimeout(() => Vibration.vibrate([0, 40, 60, 90]), STAR_MS)
    const end = setTimeout(onDone, CELEBRATION_MS)
    return () => {
      clearTimeout(buzz)
      clearTimeout(end)
    }
  }, [clock, onDone, reducedMotion])

  const veil = clock.interpolate({
    inputRange: [0, 224, 2752, CELEBRATION_MS],
    outputRange: [0, 1, 1, 0],
  })
  const half = BURST / 2
  const medal = track(clock, STAR_MS, 700, Easing.bezier(0.3, 1.7, 0.5, 1), (p) => 0.2 + 0.8 * p)
  const medalOpacity = track(clock, STAR_MS, 700, Easing.bezier(0.3, 1.7, 0.5, 1), (p) =>
    Math.min(p, 1),
  )
  const spin = trackDegrees(clock, STAR_MS, 900, swoop, (p) => between(-216, 0, p))
  const spinScale = track(clock, STAR_MS, 900, swoop, (p) => between(0.4, 1, p))

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: veil }]}>
      <Pressable
        accessibilityRole="alert"
        accessibilityLabel={t.perfectDay}
        onPress={onDone}
        style={[
          StyleSheet.absoluteFill,
          {
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            backgroundColor: tint(theme.bg, 0.92),
          },
        ]}
      >
        <View style={{ width: BURST, height: BURST }}>
          {HABITS.map((habit, index) => {
            const turn = (index * 360) / HABITS.length
            const place = (pick: 'x' | 'y') =>
              track(clock, index * 50, 950, Easing.bezier(0.55, 0, 0.3, 1), (p) => {
                const frame = gather(p)
                return at(turn + frame.angle, frame.reach)[pick]
              })
            return (
              <Animated.View
                key={habit}
                style={{
                  position: 'absolute',
                  left: half - 14,
                  top: half - 14,
                  opacity: track(clock, index * 50, 950, linear, (p) => gather(p).opacity),
                  transform: [
                    { translateX: place('x') },
                    { translateY: place('y') },
                    { scale: track(clock, index * 50, 950, linear, (p) => gather(p).scale) },
                  ],
                }}
              >
                <Icon name={habit} size={28} color={theme.accent} />
              </Animated.View>
            )
          })}

          {[1150, 1350].map((start, index) => (
            <Animated.View
              key={start}
              style={{
                position: 'absolute',
                left: half - 64,
                top: half - 64,
                width: 128,
                height: 128,
                borderRadius: 64,
                borderWidth: index === 0 ? 3 : 1.5,
                borderColor: theme.accent,
                opacity: track(clock, start, 900, Easing.bezier(0.1, 0.7, 0.3, 1), (p) =>
                  between(0.8, 0, p),
                ),
                transform: [
                  {
                    scale: track(clock, start, 900, Easing.bezier(0.1, 0.7, 0.3, 1), (p) =>
                      between(1, 2.4, p),
                    ),
                  },
                ],
              }}
            />
          ))}

          {Array.from({ length: SPARKS }, (_, index) => {
            const turn = (index * 360) / SPARKS
            const star = index % 2 === 0
            const reach = star ? 164 : 118
            const ease = Easing.bezier(0.2, 0.7, 0.3, 1)
            const place = (pick: 'x' | 'y') =>
              track(clock, 1150, 1300, ease, (p) => at(turn, between(64, reach, p))[pick])
            return (
              <Animated.View
                key={index}
                style={{
                  position: 'absolute',
                  left: half - (star ? 8 : 4),
                  top: half - (star ? 8 : 4),
                  opacity: track(clock, 1150, 1300, linear, (p) =>
                    p < 0.55 ? 1 : 1 - (p - 0.55) / 0.45,
                  ),
                  transform: [
                    { translateX: place('x') },
                    { translateY: place('y') },
                    { scale: track(clock, 1150, 1300, ease, (p) => between(1.2, 0.3, p)) },
                  ],
                }}
              >
                {star ? (
                  <Icon name="star" size={16} color={theme.accent} filled />
                ) : (
                  <View
                    style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: theme.accent }}
                  />
                )}
              </Animated.View>
            )
          })}

          <Animated.View
            style={{
              position: 'absolute',
              left: half - 64,
              top: half - 64,
              width: 128,
              height: 128,
              borderRadius: 64,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: theme.accent,
              opacity: medalOpacity,
              transform: [{ scale: medal }],
            }}
          >
            <Animated.View style={{ transform: [{ rotate: spin }, { scale: spinScale }] }}>
              <Icon name="star" size={72} color={theme.accentInk} filled />
            </Animated.View>
          </Animated.View>
        </View>
        <Animated.View
          style={{
            opacity: track(clock, 1300, 600, swoop, (p) => p),
            transform: [{ translateY: track(clock, 1300, 600, swoop, (p) => between(14, 0, p)) }],
          }}
        >
          <Text size={28} weight={700}>
            {t.perfectDay}
          </Text>
        </Animated.View>
      </Pressable>
    </Animated.View>
  )
}

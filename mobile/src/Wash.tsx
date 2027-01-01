import { StyleSheet } from 'react-native'
import { useSafeAreaFrame } from 'react-native-safe-area-context'
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg'
import { usePrefs } from './prefs'

/** The soft color glow behind every screen. */
export function Wash() {
  const { theme } = usePrefs()
  /** The whole screen. On Android, the window's size can leave out the system bars. */
  const { width, height } = useSafeAreaFrame()
  const [first, second, third] = theme.washes

  const glows = [
    { id: 'second', color: second, x: 0.64, y: 1.12, rx: 660, ry: 540 },
    { id: 'first', color: first, x: -0.04, y: 0.06, rx: 720, ry: 540 },
    { id: 'third', color: third, x: 0.9, y: -0.06, rx: 640, ry: 440 },
  ]

  return (
    <Svg
      style={StyleSheet.absoluteFill}
      width={width}
      height={height}
      opacity={theme.washStrength}
      pointerEvents="none"
    >
      <Defs>
        {glows.map(({ id, color, x, y, rx, ry }) => (
          <RadialGradient
            key={id}
            id={id}
            gradientUnits="userSpaceOnUse"
            cx={x * width}
            cy={y * height}
            rx={rx}
            ry={ry}
          >
            <Stop offset="0" stopColor={color} stopOpacity="1" />
            <Stop offset="0.7" stopColor={color} stopOpacity="0" />
          </RadialGradient>
        ))}
      </Defs>
      {glows.map(({ id }) => (
        <Rect key={id} width={width} height={height} fill={`url(#${id})`} />
      ))}
    </Svg>
  )
}

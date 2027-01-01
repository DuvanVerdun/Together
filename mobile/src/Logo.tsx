import { useId } from 'react'
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg'
import type { Theme } from './theme'

interface Props {
  sweep: Theme['sweep']
  size: number
}

/** The Two halves mark: one half for each of you, with one gradient across both. */
export function Logo({ sweep, size }: Props) {
  const id = useId()
  const [first, second, third, last] = sweep
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" fill={`url(#${id})`}>
      <Defs>
        <LinearGradient id={id} gradientUnits="userSpaceOnUse" x1="16" y1="18" x2="84" y2="84">
          <Stop offset="0" stopColor={first} />
          <Stop offset="0.45" stopColor={second} />
          <Stop offset="0.68" stopColor={third} />
          <Stop offset="1" stopColor={last} />
        </LinearGradient>
      </Defs>
      <Path d="M48 10A33 33 0 0 0 48 76Z" />
      <Path d="M52 24A33 33 0 0 1 52 90Z" />
    </Svg>
  )
}

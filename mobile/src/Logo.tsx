import { useId } from 'react'
import Svg, { Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg'
import type { Theme } from './theme'

interface Props {
  sweep: Theme['sweep']
  size: number
}

/** One gradient, from the top left to the bottom right. */
function Sweep({
  id,
  sweep,
  from,
  to,
}: { id: string; from: number; to: number } & Omit<Props, 'size'>) {
  const [first, second, third, last] = sweep
  return (
    <Defs>
      <LinearGradient id={id} gradientUnits="userSpaceOnUse" x1={from} y1={from} x2={to} y2={to}>
        <Stop offset="0" stopColor={first} />
        <Stop offset="0.45" stopColor={second} />
        <Stop offset="0.68" stopColor={third} />
        <Stop offset="1" stopColor={last} />
      </LinearGradient>
    </Defs>
  )
}

const Halves = () => (
  <>
    <Path d="M48 10A33 33 0 0 0 48 76Z" />
    <Path d="M52 24A33 33 0 0 1 52 90Z" />
  </>
)

/** The Two halves mark: one half for each of you, with one gradient across both. */
export function Logo({ sweep, size }: Props) {
  const id = useId()
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" fill={`url(#${id})`}>
      <Sweep id={id} sweep={sweep} from={17} to={84} />
      <Halves />
    </Svg>
  )
}

/** The icon on the home screen: the mark in white, with the gradient behind it. */
export function AppIcon({ sweep, size }: Props) {
  const id = useId()
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Sweep id={id} sweep={sweep} from={4} to={96} />
      <Rect width={100} height={100} rx={28} fill={`url(#${id})`} />
      <G fill="#ffffff" transform="translate(18 18) scale(0.64)">
        <Halves />
      </G>
    </Svg>
  )
}

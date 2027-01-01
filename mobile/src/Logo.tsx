import Svg, { Path } from 'react-native-svg'

/** The Two halves mark: one half for each of you. */
export function Logo({ color, size }: { color: string; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" fill={color}>
      <Path d="M48 10A33 33 0 0 0 48 76Z" />
      <Path d="M52 24A33 33 0 0 1 52 90Z" />
    </Svg>
  )
}

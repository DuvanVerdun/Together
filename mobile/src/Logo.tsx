import Svg, { Path } from 'react-native-svg'

const PETAL = 'M0 0 C 64 -26 80 -104 14 -160 C -32 -118 -50 -46 0 0Z'

/** The Bloom mark: five petals, one per habit. */
export function Logo({ color, size }: { color: string; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="83.5 65.8 350 350" fill={color}>
      {[0, 1, 2, 3, 4].map((turn) => (
        <Path
          key={turn}
          d={PETAL}
          transform={`translate(256 256) rotate(${turn * 72}) translate(-6 -24)`}
        />
      ))}
    </Svg>
  )
}

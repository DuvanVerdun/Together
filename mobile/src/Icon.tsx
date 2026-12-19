import type { ReactNode } from 'react'
import Svg, { Circle, Path, Rect } from 'react-native-svg'

const PATHS = {
  plan: <Path d="M5.500 21V4M5.500 4.500h13l-3 4.250 3 4.250h-13" />,

  work: (
    <>
      <Rect x="3" y="7.5" width="18" height="12.5" rx="3" />
      <Path d="M8.5 7.5V6a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v1.5M3 12.75h18" />
    </>
  ),
  sleep: (
    <>
      <Circle cx="10.5" cy="13.5" r="7.5" />
      <Path d="M7 12.5q1.25 1.4 2.5 0M12 12.5q1.25 1.4 2.5 0M9.5 17h2" />
      <Path d="M16.5 3H21l-4.5 4.5H21" />
    </>
  ),
  eat: (
    <>
      <Path d="M5 3v5a3 3 0 0 0 6 0V3M8 3v18" />
      <Path d="M18.5 21V3c-2.5 1.5-3.5 4.5-3.5 8v3h3.5" />
    </>
  ),
  activity: (
    <>
      <Circle cx="14.5" cy="4.5" r="1.75" />
      <Path d="M6.5 11l3-3 4 1 2.5 3.500h3" />
      <Path d="M13.500 9l-3 5.500 4 2.500-1 4.500M10.500 14.500L8 18H4" />
    </>
  ),
  meditation: (
    <>
      <Circle cx="12" cy="4.75" r="2" />
      <Path d="M8.5 15.5V12a3.5 3.5 0 0 1 7 0v3.5M8.5 12.5L4.5 16M15.5 12.5l4 3.500" />
      <Path d="M4 19.5c3.500-3.500 12.500-3.500 16 0-3.500 2-12.500 2-16 0z" />
    </>
  ),

  good: (
    <>
      <Path d="M3 12.5h18a9 8 0 0 1-18 0z" />
      <Path d="M12 12.500c0-4 2.500-7.500 7-8 .5 4.500-2.500 7.500-7 8zM12 12.500C11.500 9.500 9 7.500 5.500 7.500c0 3 2.500 5 6.500 5z" />
    </>
  ),
  bad: (
    <>
      <Path d="M4 10c0-3.500 3.500-6 8-6s8 2.500 8 6zM3.500 13.500h17" />
      <Path d="M4.500 17h15a3 3 0 0 1-3 3h-9a3 3 0 0 1-3-3z" />
    </>
  ),
  skipped: (
    <>
      <Circle cx="12" cy="12" r="8.5" />
      <Path d="M6 6l12 12" />
    </>
  ),

  heart: (
    <Path d="M12 20s-8.500-4.800-8.500-11a4.600 4.600 0 0 1 8.500-2.500A4.600 4.600 0 0 1 20.500 9c0 6.200-8.500 11-8.500 11z" />
  ),
  crown: <Path d="M5 19h14M4.500 15.500L3.500 7l5 3.500L12 4.500l3.500 6 5-3.500-1 8.500z" />,
  flame: (
    <Path d="M12.500 3c.5 4 6 5.500 6 11.500a6.500 6.500 0 0 1-13 0c0-2.500 1-4.500 2.500-5.500 0 2 .8 3 2 3.500C9.500 8.500 10.500 5.500 12.500 3z" />
  ),
  star: <Path d="M12 3.500l2.600 5.300 5.900.9-4.250 4.100 1 5.850L12 16.900l-5.250 2.750 1-5.850L3.500 9.700l5.900-.9z" />,

  today: (
    <>
      <Rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <Path d="M8 12.500l3 3 5-6" />
    </>
  ),
  journal: (
    <>
      <Path d="M5.500 5.500a2 2 0 0 1 2-2h11v14h-11a2 2 0 0 0-2 2z" />
      <Path d="M5.500 19.500a2 2 0 0 0 2 2h11v-4M9.500 8h5M9.500 11.500h3" />
    </>
  ),
  wins: (
    <>
      <Path d="M8 4h8v5.500a4 4 0 0 1-8 0z" />
      <Path d="M8 6H4.500v1.500A3 3 0 0 0 8 10.500M16 6h3.500v1.500a3 3 0 0 1-3.500 3M12 13.500V17M8.500 20.500h7M10 17h4" />
    </>
  ),
  summary: <Path d="M5.500 20v-8M12 20V4M18.500 20v-5" />,
  settings: (
    <>
      <Path d="M4 7.500h8.500M17.500 7.500H20M4 16.500h2.500M11.500 16.500H20" />
      <Circle cx="15" cy="7.500" r="2.500" />
      <Circle cx="9" cy="16.500" r="2.500" />
    </>
  ),
  clip: (
    <Path d="M19.500 11.500l-7.300 7.300a4.600 4.600 0 0 1-6.500-6.500l7.800-7.800a3.100 3.100 0 0 1 4.400 4.400l-7.800 7.800a1.500 1.500 0 0 1-2.200-2.200l7.200-7.200" />
  ),
  image: (
    <>
      <Rect x="3.5" y="4.5" width="17" height="15" rx="3.5" />
      <Circle cx="9" cy="10" r="1.5" />
      <Path d="M20.500 15.500L16 11l-8.500 8.500" />
    </>
  ),
  check: <Path d="M5 12.500l4.500 4.500L19 7.500" />,
  plus: <Path d="M12 5.500v13M5.500 12h13" />,
  close: <Path d="M6.500 6.500l11 11M17.500 6.500l-11 11" />,
  left: <Path d="M14.500 6l-6 6 6 6" />,
  right: <Path d="M9.500 6l6 6-6 6" />,

  sun: (
    <>
      <Circle cx="12" cy="12" r="4" />
      <Path d="M12 2.500V5M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300L7 7M17 17l1.700 1.700M18.700 5.300L17 7M7 17l-1.700 1.700" />
    </>
  ),
  moon: <Path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z" />,
  flower: (
    <>
      <Circle cx="12" cy="12" r="2.500" />
      <Path d="M9.700 10.900C6.500 8.500 8 3.500 12 3.500s5.500 5 2.300 7.400M14.500 11.200c1.100-3.800 6.300-3.600 6.900.3.600 3.900-3.900 6.100-7 3.700M13.800 14.200c3.700 1.600 2.900 6.600-1 6.900M10.200 14.200c-3.700 1.600-2.900 6.600 1 6.900h1.600M9.500 11.200c-1.100-3.800-6.300-3.600-6.900.3-.6 3.900 3.900 6.100 7 3.700" />
    </>
  ),
  globe: (
    <>
      <Circle cx="12" cy="12" r="8.500" />
      <Path d="M3.500 12h17M12 3.500c3 3 3 14 0 17-3-3-3-14 0-17z" />
    </>
  ),
  signOut: <Path d="M14 4h3a2.500 2.500 0 0 1 2.500 2.500v11A2.500 2.500 0 0 1 17 20h-3M9 8l-4 4 4 4M5 12h10" />,
} satisfies Record<string, ReactNode>

export type IconName = keyof typeof PATHS

interface Props {
  name: IconName
  color: string
  size?: number
  /** Solid instead of outlined, as the crown, flame, star and heart are when lit. */
  filled?: boolean
}

/** The icon set, drawn as strokes in one color. */
export function Icon({ name, color, size = 20, filled = false }: Props) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? color : 'none'}
      stroke={color}
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {PATHS[name]}
    </Svg>
  )
}

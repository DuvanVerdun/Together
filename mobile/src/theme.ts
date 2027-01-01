import type { Color, Mode } from '@client/choices'

export interface Theme {
  mode: Mode
  color: Color
  bg: string
  surface: string
  sunken: string
  text: string
  muted: string
  line: string
  accent: string
  accentInk: string
  second: string
  error: string
  washes: [string, string, string]
  washStrength: number
  /** The gradient across the logo. */
  sweep: [string, string, string, string]
  /** Phone bar icons: dark ones on a light screen. */
  bars: 'dark' | 'light'
}

const LIGHT = {
  surface: 'rgba(255,255,255,0.64)',
  sunken: 'rgba(28,28,30,0.05)',
  washStrength: 1,
}
const DARK = {
  surface: 'rgba(255,255,255,0.06)',
  sunken: 'rgba(255,255,255,0.07)',
  washStrength: 0.8,
}

const themes: Record<Color, Record<Mode, Theme>> = {
  blue: {
    light: {
      ...LIGHT,
      mode: 'light',
      color: 'blue',
      bg: '#f9f8f3',
      text: '#1c1c1e',
      muted: '#6b6b70',
      line: 'rgba(28,28,30,0.09)',
      accent: '#1a62ff',
      accentInk: '#ffffff',
      second: '#d6701f',
      error: '#c0262d',
      washes: ['#a6c6ff', '#cdb8ff', '#ffc7a3'],
      sweep: ['#1a62ff', '#8f6bff', '#ff4f8b', '#ffb27a'],
      bars: 'dark',
    },
    dark: {
      ...DARK,
      mode: 'dark',
      color: 'blue',
      bg: '#0e0e10',
      text: '#ededf0',
      muted: '#94949c',
      line: 'rgba(255,255,255,0.09)',
      accent: '#4a90e8',
      accentInk: '#08111f',
      second: '#c4772f',
      error: '#ff7a7f',
      washes: ['#1a2f5c', '#2d2160', '#4a2414'],
      sweep: ['#74b2ff', '#a78bfa', '#ff86b2', '#f0a070'],
      bars: 'light',
    },
  },
  pink: {
    light: {
      ...LIGHT,
      mode: 'light',
      color: 'pink',
      bg: '#fcf6f8',
      text: '#3d1427',
      muted: '#85566c',
      line: 'rgba(61,20,39,0.1)',
      sunken: 'rgba(61,20,39,0.05)',
      accent: '#e8206c',
      accentInk: '#ffffff',
      second: '#6d5ce7',
      error: '#b3141c',
      washes: ['#ffb0cd', '#dcb8ff', '#ffcba0'],
      sweep: ['#7c5cff', '#dd267b', '#f05571', '#ffb27a'],
      bars: 'dark',
    },
    dark: {
      ...DARK,
      mode: 'dark',
      color: 'pink',
      bg: '#140c10',
      text: '#f6e9ef',
      muted: '#ab8b9b',
      line: 'rgba(255,255,255,0.09)',
      accent: '#e0598f',
      accentInk: '#1f0711',
      second: '#7b74e0',
      error: '#ff7a7f',
      washes: ['#5a1f3a', '#3a1f58', '#4a2a14'],
      sweep: ['#a59dff', '#f674ac', '#fa8191', '#f0a070'],
      bars: 'light',
    },
  },
}

export const themeFor = (color: Color, mode: Mode): Theme => themes[color][mode]

/** "#1a62ff" at 24% -> "rgba(26,98,255,0.24)". */
export function tint(hex: string, alpha: number): string {
  const value = hex.replace('#', '')
  const [r, g, b] = [0, 2, 4].map((at) => parseInt(value.slice(at, at + 2), 16))
  return `rgba(${r},${g},${b},${alpha})`
}

export const RADIUS = 22

/** The settings someone can choose, always between two options. */
export const MODES = ['light', 'dark'] as const
export type Mode = (typeof MODES)[number]

export { COLORS, type Color } from '../shared/day'

export const LANGUAGES = ['en', 'es'] as const
export type Language = (typeof LANGUAGES)[number]

/** Where each choice is saved on the device. */
export const MODE_KEY = 'together.mode'
export const COLOR_KEY = 'together.color'
export const LANGUAGE_KEY = 'together.language'
/** The signed-in person's own color, so the next loading screen starts with it. */
export const DEFAULT_COLOR_KEY = 'together.defaultColor'

/** A saved choice, or null if there is none or it no longer exists. */
export function pick<T extends string>(value: string | null, allowed: readonly T[]): T | null {
  return allowed.find((option) => option === value) ?? null
}

export function other<T>([first, second]: readonly [T, T], current: T): T {
  return current === first ? second : first
}

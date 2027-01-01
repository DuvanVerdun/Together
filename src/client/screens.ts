/** In the order of the navigation. */
export const SCREENS = ['today', 'journal', 'summary', 'settings'] as const
export type Screen = (typeof SCREENS)[number]

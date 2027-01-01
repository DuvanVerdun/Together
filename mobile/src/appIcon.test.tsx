import type { Color } from '@client/choices'
import { screen } from '@testing-library/react-native'
import { renderUI } from '../test/render'
import { createAppIcon } from './appIcon'
import { SettingsView } from './components/SettingsView'

jest.mock('expo', () => {
  let shown: string | null = null
  return {
    requireOptionalNativeModule: () => ({
      getAppIconName: () => shown,
      setAlternateAppIcon: async (name: string | null) => (shown = name),
    }),
  }
})

const me = { id: 'pal1', name: 'Duvanos', defaultColor: 'blue' } as const

const pinkIcon = () => screen.getAllByRole('button', { name: 'Pink' })[1]!

test('the app icon changes without changing the color of the app', async () => {
  const { user } = await renderUI(<SettingsView me={me} onSignOut={jest.fn()} />)
  expect(screen.getByText('App icon')).toBeOnTheScreen()
  expect(pinkIcon()).not.toBeSelected()

  await user.press(pinkIcon())

  expect(pinkIcon()).toBeSelected()
  expect(screen.getAllByRole('button', { name: 'Blue' })[0]).toBeSelected()
})

test.each<[string, string | null, Color]>([
  ['keeps the old icon if Android refuses', null, 'blue'],
  ['shows the new icon if Android accepts', 'Pink', 'pink'],
])('%s', async (_, shown, expected) => {
  const icon = createAppIcon({
    getAppIconName: () => shown,
    setAlternateAppIcon: async (name) => name,
  })
  expect(await icon.use('pink')).toBe(expected)
})

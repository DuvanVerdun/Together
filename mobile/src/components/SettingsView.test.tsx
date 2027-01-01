import { screen } from '@testing-library/react-native'
import { renderUI } from '../../test/render'
import { SettingsView } from './SettingsView'

const me = { id: 'pal1', name: 'Duvanos', defaultColor: 'blue' as const }

describe('SettingsView', () => {
  it('shows both options of each setting and changes with one tap', async () => {
    const { user } = await renderUI(<SettingsView me={me} onSignOut={jest.fn()} />)
    expect(screen.getByLabelText('Blue')).toBeSelected()

    await user.press(screen.getByLabelText('Pink'))
    expect(screen.getByLabelText('Pink')).toBeSelected()

    await user.press(screen.getByLabelText('Pink'))
    expect(screen.getByLabelText('Pink')).toBeSelected()

    await user.press(screen.getByLabelText('Español'))
    expect(screen.getByText('Idioma')).toBeOnTheScreen()
  })

  it('signs out', async () => {
    const onSignOut = jest.fn()
    const { user } = await renderUI(<SettingsView me={me} onSignOut={onSignOut} />)
    await user.press(screen.getByText('Sign out'))
    expect(onSignOut).toHaveBeenCalledTimes(1)
  })
})

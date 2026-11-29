import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { toISODate } from '../shared/dates'
import { emptyDay } from '../shared/day'
import { App } from './App'
import { duvanos, rulitos, installFakeApi } from './test/fakeApi'
import { renderUI } from './test/render'

const today = toISODate(new Date())

afterEach(() => vi.unstubAllGlobals())

const card = (name: string) => within(screen.getByRole('region', { name }))
const workCard = async () => within(await screen.findByRole('region', { name: 'Work' }))

describe('signing in', () => {
  it('picks a person, checks the password and opens today', async () => {
    installFakeApi()
    const { user } = renderUI(<App />)

    await user.click(await screen.findByRole('button', { name: /Duvanos/ }))
    await user.type(screen.getByLabelText('Password'), 'wrong')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Wrong password')

    await user.clear(screen.getByLabelText('Password'))
    await user.type(screen.getByLabelText('Password'), 'right')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByText('0 of 5 done')).toBeInTheDocument()
  })

  it('signs out', async () => {
    installFakeApi({ signedInAs: duvanos })
    const { user } = renderUI(<App />)
    await user.click(await screen.findByRole('button', { name: 'Sign out' }))
    expect(await screen.findByText('Who are you?')).toBeInTheDocument()
  })
})

describe('logging', () => {
  it('saves every tap in order', async () => {
    const server = installFakeApi({ signedInAs: duvanos })
    const { user } = renderUI(<App />)
    const work = await workCard()

    await user.click(work.getByRole('button', { name: '+30m' }))
    await user.click(work.getByRole('button', { name: '+1h' }))

    expect(work.getByRole('textbox')).toHaveValue('1h 30m')
    expect(screen.getByText('1 of 5 done')).toBeInTheDocument()
    await waitFor(() =>
      expect(server.saved).toEqual([
        { date: today, patch: { workMin: 30 } },
        { date: today, patch: { workMin: 90 } },
      ]),
    )
    // Success is silent.
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('shows the real value again when saving fails', async () => {
    const server = installFakeApi({ signedInAs: duvanos })
    server.failSaves = true
    const { user } = renderUI(<App />)
    const work = await workCard()

    await user.click(work.getByRole('button', { name: '+30m' }))

    await waitFor(() => expect(work.getByRole('textbox')).toHaveValue('0m'))
    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't save")
  })

  it('can go back to yesterday', async () => {
    const server = installFakeApi({ signedInAs: duvanos })
    const { user } = renderUI(<App />)
    await workCard()

    expect(screen.getByRole('button', { name: 'Next day' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Previous day' }))
    await user.click(card('Work').getByRole('button', { name: '+1h' }))

    expect(screen.getByText('Yesterday')).toBeInTheDocument()
    await waitFor(() => expect(server.saved).toHaveLength(1))
    expect(server.saved[0]!.date < today).toBe(true)
  })
})

describe('accountability pal', () => {
  it("shows the partner's day without letting you edit it", async () => {
    installFakeApi({
      signedInAs: duvanos,
      days: { [rulitos.id]: [{ ...emptyDay(today), workMin: 150, activity: true }] },
    })
    const { user } = renderUI(<App />)

    const peek = await screen.findByRole('button', { name: 'View: Rulitos' })
    expect(peek).toHaveTextContent('2 of 5 done · 💼 2h 30m')

    await user.click(peek)
    expect(screen.getByText("Viewing Rulitos's log (read only)")).toBeInTheDocument()
    expect(card('Work').getByRole('textbox')).toHaveValue('2h 30m')
    expect(card('Work').getByRole('textbox')).toBeDisabled()
    expect(screen.queryByRole('button', { name: '+30m' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Dashboard' }))
    expect(card('Time worked').getByText('2h 30m', { selector: '.hero-number' })).toBeVisible()
  })
})

describe('preferences', () => {
  it('toggles language, mode and color, and remembers them', async () => {
    installFakeApi({ signedInAs: duvanos })
    const { user } = renderUI(<App />)
    await workCard()

    await user.click(screen.getByRole('button', { name: 'Cambiar a español' }))
    expect(screen.getByRole('region', { name: 'Trabajo' })).toBeInTheDocument()
    expect(localStorage.getItem('accpal.language')).toBe('es')

    const html = document.documentElement.dataset
    expect(html).toMatchObject({ mode: 'light', color: 'blue' })

    // Pink works in dark mode too: the two switches are independent.
    await user.click(screen.getByRole('button', { name: 'Cambiar color' }))
    await user.click(screen.getByRole('button', { name: 'Claro u oscuro' }))
    expect(html).toMatchObject({ mode: 'dark', color: 'pink' })
    expect(localStorage.getItem('accpal.mode')).toBe('dark')
    expect(localStorage.getItem('accpal.color')).toBe('pink')

    await user.click(screen.getByRole('button', { name: 'Claro u oscuro' }))
    expect(html).toMatchObject({ mode: 'light', color: 'pink' })
  })

  it('starts pink for Rulitos', async () => {
    installFakeApi({ signedInAs: rulitos })
    renderUI(<App />)
    await workCard()
    expect(document.documentElement.dataset.color).toBe('pink')
  })
})

describe('desktop layout', () => {
  it('shows the log and the dashboard side by side', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('min-width'),
      addEventListener() {},
      removeEventListener() {},
    }))
    installFakeApi({ signedInAs: duvanos })
    renderUI(<App />)

    await workCard()
    expect(await screen.findByRole('region', { name: 'Streaks' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Dashboard' })).not.toBeInTheDocument()
  })
})

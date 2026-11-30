import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { toISODate } from '../shared/dates'
import { emptyDay } from '../shared/day'
import { App } from './App'
import { duvanos, installFakeApi, rulitos } from './test/fakeApi'
import { renderUI } from './test/render'

const today = toISODate(new Date())

afterEach(() => {
  vi.unstubAllGlobals()
  window.location.hash = ''
})

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const card = (name: string) => within(screen.getByRole('region', { name }))
const workCard = async () => within(await screen.findByRole('region', { name: 'Work' }))
const heading = (name: string) => screen.findByRole('heading', { level: 1, name })

function useDesktopScreen() {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('min-width'),
    addEventListener() {},
    removeEventListener() {},
  }))
}

describe('signing in', () => {
  it('picks a person, checks the password and opens today', async () => {
    installFakeApi()
    const { user } = renderUI(<App />)

    await user.click(await screen.findByRole('button', { name: /Duvanos/ }))
    await user.type(screen.getByLabelText('Password'), 'wrong')
    await user.click(button('Sign in'))
    expect(await screen.findByRole('alert')).toHaveTextContent('Wrong password')

    await user.clear(screen.getByLabelText('Password'))
    await user.type(screen.getByLabelText('Password'), 'right')
    await user.click(button('Sign in'))
    expect(await heading('Today')).toBeInTheDocument()
  })

  it('signs out from the settings menu', async () => {
    installFakeApi({ signedInAs: duvanos })
    const { user } = renderUI(<App />)
    await workCard()

    await user.click(button('Settings'))
    await user.click(button('Sign out'))
    expect(await screen.findByRole('group', { name: 'Who are you?' })).toBeInTheDocument()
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
    expect(button(/Duvanos/)).toHaveTextContent('1/5 · 1h 30m')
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

  it('goes back a day and returns by tapping the title', async () => {
    const server = installFakeApi({ signedInAs: duvanos })
    const { user } = renderUI(<App />)
    await workCard()

    expect(button('Next day')).toBeDisabled()
    await user.click(button('Previous day'))
    await user.click(card('Work').getByRole('button', { name: '+1h' }))

    expect(await heading('Yesterday')).toBeInTheDocument()
    await waitFor(() => expect(server.saved).toHaveLength(1))
    expect(server.saved[0]!.date < today).toBe(true)

    await user.click(button('Yesterday'))
    expect(await heading('Today')).toBeInTheDocument()
  })

  it('writes the plan, checks it and saves both', async () => {
    const server = installFakeApi({ signedInAs: duvanos })
    const { user } = renderUI(<App />)
    await workCard()
    const plan = card('Plan')

    await user.type(plan.getByRole('textbox'), 'Study React')
    // Tapping elsewhere saves it too.
    await user.tab()
    await user.click(plan.getByRole('button', { name: 'Did you do it?' }))

    await waitFor(() =>
      expect(server.saved).toEqual([
        { date: today, patch: { plan: 'Study React' } },
        { date: today, patch: { planDone: true } },
      ]),
    )
    // The plan is not one of the five habits.
    expect(button(/Duvanos/)).toHaveTextContent('0/5')
  })

  it('celebrates a perfect day', async () => {
    const perfect = {
      ...emptyDay(today),
      workMin: 60,
      sleep: { start: '23:00', end: '07:00' },
      meals: { breakfast: 'good', lunch: 'good', dinner: 'good' } as const,
      activity: true,
      meditationMin: 5,
    }
    installFakeApi({ signedInAs: duvanos, days: { [duvanos.id]: [perfect] } })
    renderUI(<App />)

    expect(await screen.findByText('Perfect day')).toBeInTheDocument()
    expect(screen.getAllByRole('img', { name: 'done' })).toHaveLength(5)
  })
})

describe('accountability pal', () => {
  it("shows the partner's day without letting you edit it", async () => {
    installFakeApi({
      signedInAs: duvanos,
      days: { [rulitos.id]: [{ ...emptyDay(today), workMin: 150, activity: true }] },
    })
    const { user } = renderUI(<App />)
    await workCard()

    // Their progress is visible before even opening it.
    await waitFor(() => expect(button(/Rulitos/)).toHaveTextContent('2/5 · 2h 30m'))

    await user.click(button(/Rulitos/))
    expect(screen.getByText(/read only/)).toBeInTheDocument()
    expect(card('Work').getByRole('textbox')).toHaveValue('2h 30m')
    expect(card('Work').getByRole('textbox')).toBeDisabled()
    expect(screen.queryByRole('button', { name: '+30m' })).not.toBeInTheDocument()

    await user.click(button('Summary'))
    await screen.findByRole('region', { name: 'Time worked' })
    expect(card('Time worked').getByText('2h 30m', { selector: '.hero-number' })).toBeVisible()
  })
})

describe('preferences', () => {
  it('toggles language, mode and color, and remembers them', async () => {
    installFakeApi({ signedInAs: duvanos })
    const { user } = renderUI(<App />)
    await workCard()
    await user.click(button('Settings'))

    await user.click(button(/Language/))
    expect(screen.getByRole('region', { name: 'Trabajo' })).toBeInTheDocument()
    expect(localStorage.getItem('accpal.language')).toBe('es')

    const html = document.documentElement.dataset
    expect(html).toMatchObject({ mode: 'light', color: 'blue' })

    // Pink works in dark mode too: the two switches are independent.
    await user.click(button(/Color/))
    await user.click(button(/Modo/))
    expect(html).toMatchObject({ mode: 'dark', color: 'pink' })
    expect(localStorage.getItem('accpal.mode')).toBe('dark')
    expect(localStorage.getItem('accpal.color')).toBe('pink')

    await user.click(button(/Modo/))
    expect(html).toMatchObject({ mode: 'light', color: 'pink' })
  })

  it('starts pink for Rulitos', async () => {
    installFakeApi({ signedInAs: rulitos })
    renderUI(<App />)
    await workCard()
    expect(document.documentElement.dataset.color).toBe('pink')
  })
})

describe('navigation', () => {
  it('gives each screen its own focus on desktop', async () => {
    useDesktopScreen()
    installFakeApi({ signedInAs: duvanos })
    const { user } = renderUI(<App />)
    await workCard()

    const menu = within(screen.getByRole('navigation'))
    expect(menu.getByRole('button', { name: 'Today' })).toHaveAttribute('aria-current', 'page')
    expect(screen.queryByRole('region', { name: 'Time worked' })).not.toBeInTheDocument()
    // Settings are always visible in the sidebar.
    expect(button(/Mode/)).toBeInTheDocument()

    await user.click(button('Summary'))
    expect(await screen.findByRole('region', { name: 'Time worked' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Work' })).not.toBeInTheDocument()
    expect(window.location.hash).toBe('#summary')
  })

  it('opens the screen named in the address', async () => {
    window.location.hash = 'summary'
    installFakeApi({ signedInAs: duvanos })
    renderUI(<App />)
    expect(await screen.findByRole('region', { name: 'Time worked' })).toBeInTheDocument()
  })
})

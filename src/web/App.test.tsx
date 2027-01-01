import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { formatDayTitle } from '../client/format'
import { addDays, toISODate } from '../shared/dates'
import { emptyDay } from '../shared/day'
import { App } from './App'
import { duvanos, GOOD_KEY, installFakeApi, linked, rulitos } from './test/fakeApi'
import { renderUI } from './test/render'

/** The loading screen has its own tests. Here it goes at once. */
vi.mock('../shared/opening', () => ({ LOGO_MS: 0, NAME_MS: 0, OPENING_MS: 0, FADE_MS: 0 }))

const today = toISODate(new Date())
const yesterday = addDays(today, -1)
/** The day's title on a phone, where it is short. */
const dateTitle = (date: string) => formatDayTitle(date, 'en', true)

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
    expect(await heading(dateTitle(today))).toBeInTheDocument()
  })

  it('signs out from the settings screen', async () => {
    installFakeApi({ signedInAs: duvanos })
    const { user } = renderUI(<App />)
    await workCard()

    await user.click(button('Settings'))
    await user.click(button('Sign out'))
    expect(await screen.findByRole('group', { name: 'Who are you?' })).toBeInTheDocument()
  })

  it('stays signed in and says so when signing out fails', async () => {
    const server = installFakeApi({ signedInAs: duvanos })
    const { user } = renderUI(<App />)
    await workCard()
    await user.click(button('Settings'))

    server.offline = true
    await user.click(button('Sign out'))
    expect(await screen.findByRole('alert')).toHaveTextContent("Can't reach the server")
    expect(button('Sign out')).toBeInTheDocument()
  })
})

describe('logging', () => {
  it('saves every tap in order', async () => {
    useDesktopScreen()
    const server = installFakeApi({ signedInAs: duvanos })
    const { user } = renderUI(<App />)
    await workCard()
    const meditation = card('Meditation')

    const field = meditation.getByRole('textbox')
    await user.clear(field)
    await user.type(field, '5{Enter}')
    await user.clear(field)
    await user.type(field, '15{Enter}')

    expect(meditation.getByRole('textbox')).toHaveValue('15m')
    expect(button(/Duvanos/)).toHaveTextContent('1/5 · 0m')
    await waitFor(() =>
      expect(server.saved).toEqual([
        { date: today, patch: { meditationMin: 5 } },
        { date: today, patch: { meditationMin: 15 } },
      ]),
    )
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('shows the real value again when saving fails', async () => {
    const server = installFakeApi({ signedInAs: duvanos })
    server.failSaves = true
    const { user } = renderUI(<App />)
    await workCard()
    const meditation = card('Meditation')

    await user.clear(meditation.getByRole('textbox'))
    await user.type(meditation.getByRole('textbox'), '5{Enter}')

    await waitFor(() => expect(meditation.getByRole('textbox')).toHaveValue('0m'))
    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't save")
  })

  it('goes back a day and returns by tapping the title', async () => {
    const server = installFakeApi({ signedInAs: duvanos })
    const { user } = renderUI(<App />)
    await workCard()

    expect(button('Next day')).toBeDisabled()
    await user.click(button('Previous day'))
    await user.click(card('Meditation').getByRole('button', { name: '+1m' }))

    expect(await heading(dateTitle(yesterday))).toBeInTheDocument()
    await waitFor(() => expect(server.saved).toHaveLength(1))
    expect(server.saved[0]!.date < today).toBe(true)

    await user.click(button(dateTitle(yesterday)))
    expect(await heading(dateTitle(today))).toBeInTheDocument()
  })

  it('writes the plan, checks it and saves both', async () => {
    useDesktopScreen()
    const server = installFakeApi({ signedInAs: duvanos })
    const { user } = renderUI(<App />)
    await workCard()
    const plan = card('Plan')

    await user.type(plan.getByRole('textbox'), 'Study React')
    await user.tab()
    await user.click(plan.getByRole('button', { name: 'Did you do it?' }))

    await waitFor(() =>
      expect(server.saved).toEqual([
        { date: today, patch: { plan: 'Study React' } },
        { date: today, patch: { planDone: true } },
      ]),
    )
    expect(button(/Duvanos/)).toHaveTextContent('0/5')
  })

  it('keeps a past plan read only', async () => {
    useDesktopScreen()
    installFakeApi({
      signedInAs: duvanos,
      days: { [duvanos.id]: [{ ...emptyDay(yesterday), plan: 'Study React' }] },
    })
    const { user } = renderUI(<App />)
    await workCard()

    await user.click(button('Previous day'))
    await heading(formatDayTitle(yesterday, 'en'))

    const plan = card('Plan')
    expect(await plan.findByText('Study React')).toBeInTheDocument()
    expect(plan.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('writes the journal for today and saves each list on its own', async () => {
    useDesktopScreen()
    const server = installFakeApi({ signedInAs: duvanos })
    const { user } = renderUI(<App />)
    await workCard()

    await user.click(button('Journal'))
    expect(await screen.findByRole('main', { name: 'Journal' })).toBeInTheDocument()
    expect(window.location.hash).toBe('#journal')

    await user.type(card("I'm grateful for...").getByRole('textbox'), 'My family{Enter}Coffee')
    await user.type(card('Daily Wins').getByRole('textbox'), 'Shipped it')
    await user.tab()

    await waitFor(() =>
      expect(server.saved).toEqual([
        { date: today, patch: { gratitude: ['My family'] } },
        { date: today, patch: { gratitude: ['My family', 'Coffee'] } },
        { date: today, patch: { wins: ['Shipped it'] } },
      ]),
    )
  })

  it('shows past journal days read only', async () => {
    useDesktopScreen()
    installFakeApi({
      signedInAs: duvanos,
      days: { [duvanos.id]: [{ ...emptyDay(yesterday), gratitude: ['Sunny day'], wins: [] }] },
    })
    const { user } = renderUI(<App />)
    await workCard()
    await user.click(button('Journal'))
    await screen.findByRole('main', { name: 'Journal' })

    await user.click(button('Previous day'))

    expect(await screen.findByText('Sunny day')).toBeInTheDocument()
    expect(screen.getByText(/read only/)).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(card('Daily Wins').getByText('Nothing was written')).toBeInTheDocument()
  })

  it('celebrates a perfect day', async () => {
    useDesktopScreen()
    const perfect = {
      ...emptyDay(today),
      sleep: { start: '23:00', end: '07:00' },
      meals: { breakfast: 'good', lunch: 'good', dinner: 'good' } as const,
      activity: true,
      meditationMin: 5,
    }
    installFakeApi({
      signedInAs: duvanos,
      days: { [duvanos.id]: [perfect] },
      work: { [duvanos.id]: linked('duvan', { [today]: 60 }) },
    })
    renderUI(<App />)

    expect(await screen.findByRole('status', { name: 'Perfect day' })).toBeInTheDocument()
    expect(screen.getAllByRole('img', { name: 'done' })).toHaveLength(5)
    expect(button(/Duvanos/).querySelector('[data-icon="star"]')).toBeInTheDocument()
  })

  it('celebrates the moment the fifth habit is done', async () => {
    useDesktopScreen()
    const almost = {
      ...emptyDay(today),
      sleep: { start: '23:00', end: '07:00' },
      meals: { breakfast: 'good', lunch: 'good', dinner: 'good' } as const,
      activity: true,
    }
    installFakeApi({
      signedInAs: duvanos,
      days: { [duvanos.id]: [almost] },
      work: { [duvanos.id]: linked('duvan', { [today]: 60 }) },
    })
    const { user } = renderUI(<App />)
    await workCard()
    await waitFor(() => expect(button(/Duvanos/)).toHaveTextContent('4/5'))
    const celebration = () => screen.queryByRole('status', { name: 'Perfect day' })
    expect(celebration()).not.toBeInTheDocument()

    const field = card('Meditation').getByRole('textbox')
    await user.clear(field)
    await user.type(field, '5{Enter}')
    await user.click(celebration()!)

    expect(celebration()).not.toBeInTheDocument()
    expect(button(/Duvanos/)).toHaveTextContent('5/5')
  })

  it("does not celebrate your partner's perfect day", async () => {
    useDesktopScreen()
    const perfect = {
      ...emptyDay(today),
      sleep: { start: '23:00', end: '07:00' },
      meals: { breakfast: 'good', lunch: 'good', dinner: 'good' } as const,
      activity: true,
      meditationMin: 5,
    }
    installFakeApi({
      signedInAs: duvanos,
      days: { [rulitos.id]: [perfect] },
      work: { [rulitos.id]: linked('rulitos', { [today]: 60 }) },
    })
    renderUI(<App />)
    await workCard()

    await waitFor(() => expect(button(/Rulitos/)).toHaveTextContent('5/5'))
    expect(screen.queryByRole('status', { name: 'Perfect day' })).not.toBeInTheDocument()
  })
})

describe('ExecutionOS', () => {
  it("links with a key, then fills in today's work time", async () => {
    useDesktopScreen()
    const server = installFakeApi({
      signedInAs: duvanos,
      account: linked('duvan', { [today]: 95 }),
    })
    const { user } = renderUI(<App />)
    const work = await workCard()
    const input = await work.findByRole('textbox', { name: 'Paste your key' })
    expect(server.syncs).toBe(1)

    await user.type(input, GOOD_KEY)
    await user.click(work.getByRole('button', { name: 'Link' }))

    expect(await work.findByText('Linked to ExecutionOS · duvan')).toBeInTheDocument()
    expect(work.getByText('1h 35m')).toBeInTheDocument()
    expect(button(/Duvanos/)).toHaveTextContent('1/5 · 1h 35m')
    expect(work.queryByRole('textbox')).not.toBeInTheDocument()

    await user.click(work.getByRole('button', { name: 'Unlink' }))
    expect(await work.findByRole('textbox', { name: 'Paste your key' })).toBeInTheDocument()
    expect(button(/Duvanos/)).toHaveTextContent('0/5 · 0m')
  })

  it('refreshes when you come back to the app', async () => {
    const server = installFakeApi({
      signedInAs: duvanos,
      work: { [duvanos.id]: linked('duvan', { [today]: 30 }) },
    })
    renderUI(<App />)
    const work = await workCard()
    expect(await work.findByText('30m')).toBeInTheDocument()

    server.work = { ...server.work, [duvanos.id]: linked('duvan', { [today]: 90 }) }
    window.dispatchEvent(new Event('focus'))

    expect(await work.findByText('1h 30m')).toBeInTheDocument()
  })
})

describe('playing together', () => {
  /** A day with the first `count` of three habits done. */
  const did = (date: string, count: number) => ({
    ...emptyDay(date),
    activity: count > 0,
    meditationMin: count > 1 ? 5 : 0,
    sleep: count > 2 ? { start: '23:00', end: '07:00' } : null,
  })
  const flame = () => screen.getByRole('img', { name: /Team flame/ })

  it('crowns whoever did more in the last 7 days, and nobody on a tie', async () => {
    useDesktopScreen()
    installFakeApi({
      signedInAs: duvanos,
      days: {
        [duvanos.id]: [did(addDays(today, -6), 2), did(addDays(today, -7), 3)],
        [rulitos.id]: [did(today, 2)],
      },
    })
    const { user } = renderUI(<App />)
    await workCard()
    const crown = { name: 'Most habits in the last 7 days' }

    await waitFor(() => expect(button(/Rulitos/)).toHaveTextContent('2/5'))
    expect(screen.queryByRole('img', crown)).not.toBeInTheDocument()

    await user.click(card('Meditation').getByRole('button', { name: '+1m' }))
    await user.click(card('Activity').getByRole('button', { name: 'Did you move today?' }))

    expect(within(button(/Duvanos/)).getByRole('img', crown)).toBeInTheDocument()
    expect(within(button(/Rulitos/)).queryByRole('img', crown)).not.toBeInTheDocument()
  })

  it("cheers your partner's day with a heart, once and for good", async () => {
    const server = installFakeApi({ signedInAs: duvanos })
    const { user } = renderUI(<App />)
    await workCard()
    const cheered = () => server.days.get(rulitos.id)?.[0]?.cheered
    expect(screen.queryByRole('button', { name: 'Cheer Rulitos on' })).not.toBeInTheDocument()

    await user.click(button(/Rulitos/))
    await user.click(button('Cheer Rulitos on'))
    expect(button('Cheer Rulitos on')).toHaveAttribute('aria-pressed', 'true')
    await waitFor(() => expect(cheered()).toBe(true))

    expect(button('Cheer Rulitos on')).toBeDisabled()
    await user.click(button('Cheer Rulitos on'))
    expect(button('Cheer Rulitos on')).toHaveAttribute('aria-pressed', 'true')
    expect(cheered()).toBe(true)
  })

  it('shows the cheer you received on that day', async () => {
    installFakeApi({
      signedInAs: duvanos,
      days: { [duvanos.id]: [{ ...emptyDay(today), cheered: true }] },
    })
    renderUI(<App />)

    expect(await screen.findByText('Rulitos cheered you on')).toBeInTheDocument()
  })

  it('shares one flame, lit once both did three habits today', async () => {
    const server = installFakeApi({
      signedInAs: duvanos,
      days: {
        [duvanos.id]: [did(yesterday, 3), did(today, 2)],
        [rulitos.id]: [did(yesterday, 3), did(today, 3)],
      },
    })
    const { user } = renderUI(<App />)
    await workCard()

    await waitFor(() => expect(flame()).toHaveAccessibleName('Team flame: 1 day streak'))
    expect(flame()).toHaveAttribute('data-lit', 'false')

    await user.type(card('Sleep').getByLabelText('Bedtime'), '23:00')
    await user.type(card('Sleep').getByLabelText('Wake up'), '07:00')

    expect(flame()).toHaveAccessibleName('Team flame: 2 day streak')
    expect(flame()).toHaveAttribute('data-lit', 'true')
    await waitFor(() => expect(server.saved).not.toHaveLength(0))
  })
})

describe('header on a phone', () => {
  const crown = { name: 'Most habits in the last 7 days' }

  it('shows the two of you overlapped, with the crown on whoever leads', async () => {
    installFakeApi({
      signedInAs: duvanos,
      days: { [rulitos.id]: [{ ...emptyDay(today), activity: true, meditationMin: 5 }] },
    })
    renderUI(<App />)
    await workCard()

    expect(await within(button('Rulitos')).findByRole('img', crown)).toBeInTheDocument()
    expect(within(button('Duvanos')).queryByRole('img', crown)).not.toBeInTheDocument()
    expect(screen.getByRole('img', { name: /Team flame/ })).toBeInTheDocument()
    expect(button('Settings')).toBeInTheDocument()
  })

  it('puts the person you are looking at on top', async () => {
    installFakeApi({ signedInAs: duvanos })
    const { user } = renderUI(<App />)
    await workCard()
    expect(button('Duvanos')).toHaveAttribute('aria-pressed', 'true')
    expect(button('Rulitos')).toHaveAttribute('aria-pressed', 'false')

    await user.click(button('Rulitos'))

    expect(button('Rulitos')).toHaveAttribute('aria-pressed', 'true')
    expect(button('Duvanos')).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByText(/read only/)).toBeInTheDocument()
  })
})

describe('accountability pal', () => {
  it("shows the partner's day without letting you edit it", async () => {
    useDesktopScreen()
    installFakeApi({
      signedInAs: duvanos,
      days: { [rulitos.id]: [{ ...emptyDay(today), activity: true }] },
      work: { [rulitos.id]: linked('rulitos', { [today]: 150 }) },
    })
    const { user } = renderUI(<App />)
    await workCard()

    await waitFor(() => expect(button(/Rulitos/)).toHaveTextContent('2/5 · 2h 30m'))

    await user.click(button(/Rulitos/))
    expect(screen.getByText(/read only/)).toBeInTheDocument()
    expect(card('Work').getByText('2h 30m')).toBeInTheDocument()
    expect(card('Work').queryByRole('button')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '+5m' })).not.toBeInTheDocument()

    await user.click(button('Summary'))
    await screen.findByRole('region', { name: 'Plans done' })
    expect(screen.getByRole('listitem', { name: 'Work' })).toHaveTextContent('1 of 7 days')
  })

  it("shows the partner's journal without letting you write in it", async () => {
    useDesktopScreen()
    installFakeApi({
      signedInAs: duvanos,
      days: {
        [rulitos.id]: [{ ...emptyDay(today), gratitude: ['Her sister'], wins: ['Got promoted'] }],
      },
    })
    const { user } = renderUI(<App />)
    await workCard()
    await user.click(button('Journal'))
    await screen.findByRole('main', { name: 'Journal' })

    await user.click(button(/Rulitos/))

    expect(await screen.findByText('Her sister')).toBeInTheDocument()
    expect(screen.getByText('Got promoted')).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add another' })).not.toBeInTheDocument()
  })
})

describe('preferences', () => {
  it('toggles language, mode and color, and remembers them', async () => {
    installFakeApi({ signedInAs: duvanos })
    const { user } = renderUI(<App />)
    await workCard()
    await user.click(button('Settings'))

    await user.click(button('Español'))
    expect(screen.getByRole('region', { name: 'Idioma' })).toBeInTheDocument()
    expect(localStorage.getItem('together.language')).toBe('es')

    const html = document.documentElement.dataset
    expect(html).toMatchObject({ mode: 'light', color: 'blue' })

    await user.click(button('Rosa'))
    await user.click(button('Oscuro'))
    expect(html).toMatchObject({ mode: 'dark', color: 'pink' })
    expect(localStorage.getItem('together.mode')).toBe('dark')
    expect(localStorage.getItem('together.color')).toBe('pink')

    await user.click(button('Claro'))
    await user.click(button('Claro'))
    expect(html).toMatchObject({ mode: 'light', color: 'pink' })
  })

  it('starts pink for Rulitos', async () => {
    installFakeApi({ signedInAs: rulitos })
    renderUI(<App />)
    await workCard()
    expect(document.documentElement.dataset.color).toBe('pink')
  })

  it('remembers the color of whoever signed in, for the next loading screen', async () => {
    installFakeApi({ signedInAs: rulitos })
    const { unmount } = renderUI(<App />)
    await workCard()
    unmount()
    document.documentElement.dataset.color = 'blue'

    installFakeApi()
    renderUI(<App />)
    expect(document.documentElement.dataset.color).toBe('pink')
  })
})

describe('navigation', () => {
  it('shows only icons on a phone, each with its name for screen readers', async () => {
    installFakeApi({ signedInAs: duvanos })
    const { user } = renderUI(<App />)
    await workCard()

    const bar = within(screen.getByRole('navigation'))
    expect(bar.getAllByRole('button').map((item) => item.textContent)).toEqual(['', '', '', ''])

    await user.click(bar.getByRole('button', { name: 'Journal' }))
    expect(await heading(dateTitle(today))).toBeInTheDocument()
    expect(window.location.hash).toBe('#journal')
  })

  it('gives each screen its own focus on desktop', async () => {
    useDesktopScreen()
    installFakeApi({ signedInAs: duvanos })
    const { user } = renderUI(<App />)
    await workCard()

    const menu = within(screen.getByRole('navigation'))
    expect(menu.getAllByRole('button').map((item) => item.textContent)).toEqual([
      'Today',
      'Journal',
      'Summary',
      'Settings',
    ])
    expect(menu.getByRole('button', { name: 'Today' })).toHaveAttribute('aria-current', 'page')
    expect(screen.queryByRole('region', { name: 'Plans done' })).not.toBeInTheDocument()

    await user.click(button('Summary'))
    expect(await screen.findByRole('region', { name: 'Plans done' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Work' })).not.toBeInTheDocument()
    expect(window.location.hash).toBe('#summary')
  })

  it('counts years back in All time', async () => {
    window.location.hash = 'summary'
    const old = { ...emptyDay('2020-05-04'), plan: 'Start', planDone: true }
    installFakeApi({ signedInAs: duvanos, days: { [duvanos.id]: [old] } })
    const { user } = renderUI(<App />)
    await screen.findByRole('region', { name: 'Plans done' })

    await user.click(button('Period: 7 days'))
    await user.click(button('All time'))
    expect(screen.queryByRole('button', { name: 'All time' })).not.toBeInTheDocument()

    await user.click(button('Period: All time'))
    expect(button('7 days')).toBeInTheDocument()
    await user.click(card('Plans done').getByText('May 2020'))
    expect(screen.queryByRole('button', { name: '7 days' })).not.toBeInTheDocument()

    expect(card('Plans done').getByText('May 2020')).toBeInTheDocument()
  })

  it('opens the screen named in the address', async () => {
    window.location.hash = 'summary'
    installFakeApi({ signedInAs: duvanos })
    renderUI(<App />)
    expect(await screen.findByRole('region', { name: 'Plans done' })).toBeInTheDocument()
  })
})

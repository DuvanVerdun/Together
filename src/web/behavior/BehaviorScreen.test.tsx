import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { addRep, createSkill } from '../../shared/behavior'
import { App } from '../App'
import { duvanos, installFakeApi, rulitos } from '../test/fakeApi'
import { renderUI } from '../test/render'

afterEach(() => {
  vi.unstubAllGlobals()
  window.location.hash = ''
})

const open = () => {
  window.location.hash = '#behavior'
}
const button = (name: string | RegExp) => screen.getByRole('button', { name })
/** The first skill title on screen (sub-skills have the same label). */
const firstTitle = () => screen.getAllByRole('textbox', { name: 'Condition' })[0]!
const heading = () => screen.findByRole('heading', { level: 1, name: /Same condition/ })

/** A skill with one condition under it, saved for a person. */
function saved(...titles: string[]) {
  const roots = titles.map((title) =>
    createSkill(title, { open: true, kids: [createSkill(`${title}: condition`, { target: 3 })] }),
  )
  return { data: roots, savedAt: 100 }
}

describe('Behavior screen', () => {
  it('opens from the navigation and starts with a few skills to edit', async () => {
    const server = installFakeApi({ signedInAs: duvanos })
    const { user } = renderUI(<App />)

    await user.click(await screen.findByRole('button', { name: 'Behavior' }))
    expect(await heading()).toBeInTheDocument()
    expect(firstTitle()).toHaveValue('Find a problem people pay for')
    // Looking is not saving.
    expect(server.behaviorSaves).toEqual([])
  })

  it('shows what is saved, logs a rep and saves it as you go', async () => {
    const server = installFakeApi({ signedInAs: duvanos })
    server.behavior.set(duvanos.id, saved('Get users'))
    open()
    const { user } = renderUI(<App />)
    await heading()

    expect(firstTitle()).toHaveValue('Get users')
    // The sub-skill is closed; open it, then log a rep on it.
    await user.click(button('Show or hide: Get users: condition'))
    const adders = screen.getAllByRole('textbox', { name: /What I did/ })
    await user.type(adders[0]!, 'Sent 10 DMs')
    await user.click(within(adders[0]!.closest('.rep-add') as HTMLElement).getByRole('button', { name: '+1 rep' }))

    expect(screen.getByText('Sent 10 DMs')).toBeInTheDocument()
    expect(document.querySelector('.stat')).toHaveTextContent('Today 1 · Total 1')
    // The save that follows the rep (opening the skill may have been saved a moment before).
    await waitFor(() =>
      expect(server.behaviorSaves.at(-1)?.data[0]?.kids[0]?.reps.map((rep) => rep.text)).toEqual([
        'Sent 10 DMs',
      ]),
    )
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('adds a skill and renames another when you leave the field', async () => {
    const server = installFakeApi({ signedInAs: duvanos })
    server.behavior.set(duvanos.id, saved('Get users'))
    open()
    const { user } = renderUI(<App />)
    await heading()

    await user.type(screen.getByRole('textbox', { name: 'New skill or goal…' }), 'Get paid')
    await user.click(button('Add'))
    const title = firstTitle()
    await user.clear(title)
    await user.type(title, 'Find users')
    await user.tab()

    await waitFor(() => expect(server.behaviorSaves.length).toBeGreaterThan(0))
    const last = server.behaviorSaves.at(-1)!
    expect(last.data.map((skill) => skill.title)).toEqual(['Find users', 'Get paid'])
  })

  it("shows your partner's skills, read only, and never saves them", async () => {
    const server = installFakeApi({ signedInAs: duvanos })
    server.behavior.set(duvanos.id, saved('Mine'))
    server.behavior.set(rulitos.id, {
      data: [
        createSkill('Hers', {
          open: true,
          kids: [createSkill('Her condition', { note: 'Her behavior' })],
          reps: [{ id: 'r1', text: 'Her rep', result: '', at: 1 }],
        }),
      ],
      savedAt: 100,
    })
    open()
    const { user } = renderUI(<App />)
    await heading()
    expect(firstTitle()).toHaveValue('Mine')

    await user.click(button(/Rulitos/))

    expect(await screen.findByText("Rulitos's reps · read only")).toBeInTheDocument()
    expect(screen.getByText('Hers')).toBeInTheDocument()
    expect(screen.getByText('Her rep')).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Delete/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Import backup' })).not.toBeInTheDocument()

    // Opening one is only for your eyes.
    await user.click(button('Show or hide: Her condition'))
    expect(screen.getByText('Her behavior')).toBeInTheDocument()
    await new Promise((resolve) => setTimeout(resolve, 800))
    expect(server.behaviorSaves).toEqual([])
    expect(server.behavior.get(rulitos.id)!.savedAt).toBe(100)
  })

  it("shows the starter skills on your partner's tab until she saves her own", async () => {
    const server = installFakeApi({ signedInAs: duvanos })
    open()
    const { user } = renderUI(<App />)
    await heading()

    await user.click(button(/Rulitos/))

    expect(await screen.findByText("Rulitos's reps · read only")).toBeInTheDocument()
    expect(screen.getByText('Find a problem people pay for')).toBeInTheDocument()
    expect(screen.queryByText('Nothing here yet.')).not.toBeInTheDocument()
    // Only shown: nothing is saved for her.
    await new Promise((resolve) => setTimeout(resolve, 800))
    expect(server.behaviorSaves).toEqual([])
    expect(server.behavior.has(rulitos.id)).toBe(false)
  })

  it('asks before deleting a skill that has reps', async () => {
    const server = installFakeApi({ signedInAs: duvanos })
    const withRep = saved('Busy')
    withRep.data[0]!.kids[0]!.reps = addRep(withRep.data, withRep.data[0]!.kids[0]!.id, 'did it', 5)[0]!.kids[0]!.reps
    server.behavior.set(duvanos.id, withRep)
    open()
    const { user } = renderUI(<App />)
    await heading()

    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    await user.click(button('Delete: Busy'))
    expect(confirm).toHaveBeenCalledWith('Delete "Busy" and everything inside?')
    expect(firstTitle()).toHaveValue('Busy')

    confirm.mockReturnValue(true)
    await user.click(button('Delete: Busy'))
    await waitFor(() => expect(server.behaviorSaves.at(-1)?.data).toEqual([]))
    confirm.mockRestore()
  })

  it('imports a backup file from the standalone app', async () => {
    const server = installFakeApi({ signedInAs: duvanos })
    server.behavior.set(duvanos.id, saved('Old'))
    open()
    const { user } = renderUI(<App />)
    await heading()
    vi.spyOn(window, 'confirm').mockReturnValue(true)

    const backup = JSON.stringify({ app: 'scnb', v: 2, savedAt: 1, data: [{ title: 'From the old app' }] })
    await user.upload(
      screen.getByLabelText('Import backup', { selector: 'input' }),
      new File([backup], 'backup.json', { type: 'application/json' }),
    )

    expect(await screen.findByDisplayValue('From the old app')).toBeInTheDocument()
    await waitFor(() => expect(server.behaviorSaves.at(-1)?.data[0]?.title).toBe('From the old app'))
  })

  it('says so when it cannot save, and keeps what you typed', async () => {
    const server = installFakeApi({ signedInAs: duvanos })
    server.behavior.set(duvanos.id, saved('Get users'))
    open()
    const { user } = renderUI(<App />)
    await heading()
    // From now on the server refuses saves.
    const fetchOk = globalThis.fetch
    vi.stubGlobal('fetch', async (input: string, init?: RequestInit) =>
      init?.method === 'PUT' && input === '/api/behavior' ? new Response('{}', { status: 500 }) : fetchOk(input, init),
    )

    await user.type(screen.getByRole('textbox', { name: 'New skill or goal…' }), 'Kept')
    await user.click(button('Add'))

    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't save your reps")
    expect(screen.getByDisplayValue('Kept')).toBeInTheDocument()
    expect(server.behaviorSaves).toEqual([])
  })
})

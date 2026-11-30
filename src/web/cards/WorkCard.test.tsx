import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { WorkLink } from '../../shared/work'
import { ApiError } from '../api'
import { renderUI } from '../test/render'
import { WorkCard } from './WorkCard'

const link: WorkLink = { username: 'duvan', status: 'ok', sessions: [] }

function renderCard(props: Partial<Parameters<typeof WorkCard>[0]> = {}) {
  const onLink = vi.fn(async (_key: string) => {})
  const onUnlink = vi.fn(async () => {})
  const view = renderUI(
    <WorkCard
      minutes={80}
      link={null}
      readOnly={false}
      onLink={onLink}
      onUnlink={onUnlink}
      {...props}
    />,
  )
  return { ...view, onLink, onUnlink }
}

const input = () => screen.getByRole('textbox', { name: 'Paste your key' })
const button = (name: string) => screen.getByRole('button', { name })

describe('WorkCard, not linked', () => {
  it('only asks for the key', async () => {
    const { user, onLink } = renderCard()
    expect(
      screen.getByText('Link ExecutionOS to fill in your work time automatically.'),
    ).toBeInTheDocument()
    expect(screen.queryByText('1h 20m')).not.toBeInTheDocument()
    expect(button('Link')).toBeDisabled()

    // Spaces picked up while copying are ignored.
    await user.type(input(), '  xos_key {Enter}')
    expect(onLink).toHaveBeenCalledExactlyOnceWith('xos_key')
  })

  it('says it is checking, since ExecutionOS can be slow', async () => {
    const { user } = renderCard({ onLink: () => new Promise(() => {}) })
    await user.type(input(), 'xos_key{Enter}')

    expect(button('Checking…')).toBeDisabled()
    expect(screen.getByText('ExecutionOS may take a minute to wake up.')).toBeInTheDocument()
  })

  it.each([
    [422, "That key didn't work. Copy it again."],
    [502, "Can't reach ExecutionOS. Try again."],
  ])('explains a %i', async (status, message) => {
    const { user } = renderCard({ onLink: () => Promise.reject(new ApiError(status)) })
    await user.type(input(), 'xos_key{Enter}')

    expect(await screen.findByText(message)).toBeInTheDocument()
    expect(button('Link')).toBeEnabled()
  })

  it('asks for a new key when the old one stopped working', () => {
    renderCard({ link: { ...link, status: 'rejected' } })
    expect(screen.getByText('Your key stopped working. Paste a new one.')).toBeInTheDocument()
    expect(input()).toBeInTheDocument()
  })
})

describe('WorkCard, linked', () => {
  it("shows the day's time and the account", async () => {
    const { user, onUnlink } = renderCard({ link })
    expect(screen.getByText('1h 20m')).toBeInTheDocument()
    expect(screen.getByText('Linked to ExecutionOS · duvan')).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()

    await user.click(button('Unlink'))
    expect(onUnlink).toHaveBeenCalledOnce()
  })

  it('says when the time may be old', () => {
    renderCard({ link: { ...link, status: 'unreachable' } })
    expect(screen.getByText('1h 20m')).toBeInTheDocument()
    expect(
      screen.getByText("Can't reach ExecutionOS. Showing the last saved time."),
    ).toBeInTheDocument()
  })

  it('says when unlinking fails', async () => {
    const { user } = renderCard({ link, onUnlink: () => Promise.reject(new ApiError(500)) })
    await user.click(button('Unlink'))
    expect(await screen.findByText("Couldn't save. Try again.")).toBeInTheDocument()
  })
})

describe("WorkCard, your partner's", () => {
  it('never offers to link or unlink', () => {
    renderCard({ readOnly: true })
    expect(screen.getByText('Not linked to ExecutionOS yet')).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('keeps the saved time when their key stopped working', () => {
    renderCard({ readOnly: true, link: { ...link, status: 'rejected' } })
    expect(screen.getByText('1h 20m')).toBeInTheDocument()
    expect(
      screen.getByText('The key stopped working. Showing the last saved time.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})

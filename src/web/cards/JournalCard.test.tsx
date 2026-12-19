import { act, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderUI } from '../test/render'
import { JournalCard } from './JournalCard'

function Stateful({
  onChange = vi.fn(),
  initial = [] as string[],
  readOnly = false,
  past = false,
}) {
  const [entries, setEntries] = useState(initial)
  return (
    <>
      <JournalCard
        kind="gratitude"
        entries={entries}
        readOnly={readOnly}
        past={past}
        onChange={(next) => {
          setEntries(next)
          onChange(next)
        }}
      />
      <button>elsewhere</button>
    </>
  )
}

const fields = () => screen.queryAllByRole('textbox')
const query = (name: string | RegExp) => screen.queryByRole('button', { name })

afterEach(() => vi.useRealTimers())

describe('JournalCard', () => {
  it('starts with one empty line and its title', () => {
    renderUI(<Stateful />)
    expect(screen.getByRole('region', { name: "I'm grateful for..." })).toBeInTheDocument()
    expect(fields()).toHaveLength(1)
    expect(fields()[0]).toHaveValue('')
    expect(fields()[0]).toHaveAttribute('placeholder', 'Something that made you smile...')
  })

  it('saves on Enter and opens a new line below', async () => {
    const onChange = vi.fn()
    const { user } = renderUI(<Stateful onChange={onChange} />)

    await user.type(fields()[0]!, '  My family {Enter}')

    expect(onChange).toHaveBeenCalledExactlyOnceWith(['My family'])
    expect(fields()).toHaveLength(2)
    expect(fields()[1]).toHaveFocus()
    expect(screen.getByRole('img', { name: '1 thing' })).toHaveTextContent('1')
  })

  it('writes several lines and saves them all together', async () => {
    const onChange = vi.fn()
    const { user } = renderUI(<Stateful onChange={onChange} />)

    await user.type(fields()[0]!, 'Coffee{Enter}Sunshine{Enter}Music')
    await user.click(screen.getByRole('button', { name: 'elsewhere' }))

    expect(onChange).toHaveBeenLastCalledWith(['Coffee', 'Sunshine', 'Music'])
    expect(screen.getByRole('img', { name: '3 things' })).toBeInTheDocument()
  })

  it('does not save an empty line, and never twice for the same list', async () => {
    const onChange = vi.fn()
    const { user } = renderUI(<Stateful onChange={onChange} />)

    await user.click(fields()[0]!)
    await user.keyboard('{Enter}')
    await user.type(fields()[0]!, 'Tea')
    await user.click(screen.getByRole('button', { name: 'elsewhere' }))
    await user.click(fields()[0]!)
    await user.click(screen.getByRole('button', { name: 'elsewhere' }))

    expect(onChange).toHaveBeenCalledExactlyOnceWith(['Tea'])
  })

  it('saves when you stop typing for a moment', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const onChange = vi.fn()
    const { user } = renderUI(<Stateful onChange={onChange} />)

    await user.type(fields()[0]!, 'Rain')
    expect(onChange).not.toHaveBeenCalled()
    await act(() => vi.advanceTimersByTimeAsync(800))

    expect(onChange).toHaveBeenCalledExactlyOnceWith(['Rain'])
  })

  it('removes a line', async () => {
    const onChange = vi.fn()
    const { user } = renderUI(<Stateful initial={['A', 'B']} onChange={onChange} />)

    await user.click(query('Remove: A')!)

    expect(onChange).toHaveBeenCalledExactlyOnceWith(['B'])
    expect(fields().map((field) => (field as HTMLTextAreaElement).value)).toEqual(['B'])
  })

  it('keeps a line to write on after removing the last one', async () => {
    const { user } = renderUI(<Stateful initial={['Only']} />)
    await user.click(query('Remove: Only')!)
    expect(fields()).toHaveLength(1)
    expect(fields()[0]).toHaveValue('')
  })

  it('adds a line with the button, and stops at thirty', async () => {
    const thirty = Array.from({ length: 29 }, (_, i) => `Item ${i}`)
    const { user } = renderUI(<Stateful initial={thirty} />)

    expect(fields()).toHaveLength(29)
    await user.click(query('Add another')!)
    expect(fields()).toHaveLength(30)
    expect(query('Add another')).not.toBeInTheDocument()
  })

  it('keeps a line to 200 characters', () => {
    renderUI(<Stateful />)
    expect(fields()[0]).toHaveAttribute('maxlength', '200')
  })

  it('is only a list when read only', () => {
    renderUI(<Stateful initial={['Sunny day', 'Good food']} readOnly />)
    expect(fields()).toHaveLength(0)
    expect(query('Add another')).not.toBeInTheDocument()
    expect(query(/Remove/)).not.toBeInTheDocument()
    expect(screen.getByText('Sunny day')).toBeInTheDocument()
    expect(screen.getByText('Good food')).toBeInTheDocument()
  })

  it('says what is missing when read only and empty', () => {
    const { unmount } = renderUI(<Stateful readOnly />)
    expect(screen.getByText('Nothing written yet')).toBeInTheDocument()
    unmount()
    renderUI(<Stateful readOnly past />)
    expect(screen.getByText('Nothing was written')).toBeInTheDocument()
  })
})

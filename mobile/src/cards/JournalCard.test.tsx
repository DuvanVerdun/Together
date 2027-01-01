import { useState } from 'react'
import { act, fireEvent, screen } from '@testing-library/react-native'
import { renderUI } from '../../test/render'
import { JournalCard } from './JournalCard'

function Stateful({
  onChange = jest.fn(),
  initial = [] as string[],
  readOnly = false,
  past = false,
}) {
  const [entries, setEntries] = useState(initial)
  return (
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
  )
}

const fields = () =>
  screen
    .queryAllByLabelText("I'm grateful for...", { exact: true })
    .filter((node) => node.props.placeholder)
const values = () => fields().map((field) => field.props.value)
const query = (name: string) => screen.queryByRole('button', { name })

afterEach(() => jest.useRealTimers())

describe('JournalCard', () => {
  it('starts with one empty line and its title', async () => {
    await renderUI(<Stateful />)
    expect(fields()).toHaveLength(1)
    expect(fields()[0]!.props.value).toBe('')
    expect(fields()[0]!.props.placeholder).toBe('Something that made you smile...')
  })

  it('saves when you leave the line, trimmed', async () => {
    const onChange = jest.fn()
    const { user } = await renderUI(<Stateful onChange={onChange} />)

    await user.type(fields()[0]!, '  My family ')

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(['My family'])
    expect(screen.getByLabelText('1 thing')).toBeTruthy()
  })

  it('saves on the keyboard key and opens a new line below', async () => {
    const onChange = jest.fn()
    const { user } = await renderUI(<Stateful onChange={onChange} />)

    await user.type(fields()[0]!, 'Coffee', { skipBlur: true })
    await fireEvent(fields()[0]!, 'submitEditing')

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(['Coffee'])
    expect(fields()).toHaveLength(2)
  })

  it('does not save an empty line, and never twice for the same list', async () => {
    const onChange = jest.fn()
    const { user } = await renderUI(<Stateful onChange={onChange} />)

    await user.type(fields()[0]!, '   ')
    await user.type(fields()[0]!, 'Tea')
    await user.type(fields()[0]!, '')

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(['Tea'])
  })

  it('saves when you stop typing for a moment', async () => {
    jest.useFakeTimers()
    const onChange = jest.fn()
    const { user } = await renderUI(<Stateful onChange={onChange} />)

    await user.type(fields()[0]!, 'Rain', { skipBlur: true })
    expect(onChange).not.toHaveBeenCalled()
    await act(() => jest.advanceTimersByTime(800))

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(['Rain'])
  })

  it('removes a line', async () => {
    const onChange = jest.fn()
    const { user } = await renderUI(<Stateful initial={['A', 'B']} onChange={onChange} />)

    await user.press(query('Remove: A')!)

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(['B'])
    expect(values()).toEqual(['B'])
  })

  it('keeps a line to write on after removing the last one', async () => {
    const { user } = await renderUI(<Stateful initial={['Only']} />)
    await user.press(query('Remove: Only')!)
    expect(values()).toEqual([''])
  })

  it('adds a line with the button, and stops at thirty', async () => {
    const twentyNine = Array.from({ length: 29 }, (_, i) => `Item ${i}`)
    const { user } = await renderUI(<Stateful initial={twentyNine} />)

    expect(fields()).toHaveLength(29)
    await user.press(query('Add another')!)
    expect(fields()).toHaveLength(30)
    expect(query('Add another')).toBeNull()
  })

  it('keeps a line to 200 characters', async () => {
    await renderUI(<Stateful />)
    expect(fields()[0]!.props.maxLength).toBe(200)
  })

  it('is only a list when read only', async () => {
    await renderUI(<Stateful initial={['Sunny day', 'Good food']} readOnly />)
    expect(fields()).toHaveLength(0)
    expect(query('Add another')).toBeNull()
    expect(screen.getByText('Sunny day')).toBeTruthy()
    expect(screen.getByText('Good food')).toBeTruthy()
  })

  it('says what is missing when read only and empty', async () => {
    const { rerenderUI } = await renderUI(<Stateful readOnly />)
    expect(screen.getByText('Nothing written yet')).toBeTruthy()
    await rerenderUI(<Stateful readOnly past />)
    expect(screen.getByText('Nothing was written')).toBeTruthy()
  })
})

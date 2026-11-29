import { fireEvent, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import type { Day, Meals } from '../../shared/day'
import { renderUI } from '../test/render'
import { ActivityCard } from './ActivityCard'
import { DurationCard } from './DurationCard'
import { EatCard } from './EatCard'
import { ProofButton } from './ProofButton'
import { SleepCard } from './SleepCard'

// Gives a card the state its parent normally holds.
function Stateful<T>(props: {
  initial: T
  onChange: (value: T) => void
  children: (value: T, change: (value: T) => void) => React.ReactNode
}) {
  const [value, setValue] = useState(props.initial)
  return props.children(value, (next) => {
    setValue(next)
    props.onChange(next)
  })
}

function renderDuration(habit: 'work' | 'meditation', initial = 0) {
  const onChange = vi.fn()
  const view = renderUI(
    <Stateful initial={initial} onChange={onChange}>
      {(minutes, change) => (
        <DurationCard habit={habit} minutes={minutes} readOnly={false} onChange={change} />
      )}
    </Stateful>,
  )
  return { ...view, onChange, input: screen.getByRole<HTMLInputElement>('textbox') }
}

describe('DurationCard', () => {
  it('adds and removes time with one tap', async () => {
    const { user, input } = renderDuration('work')
    await user.click(screen.getByRole('button', { name: '+1h' }))
    await user.click(screen.getByRole('button', { name: '+30m' }))
    await user.click(screen.getByRole('button', { name: '−15m' }))
    expect(input).toHaveValue('1h 15m')
  })

  it('accepts a typed amount', async () => {
    const { user, input, onChange } = renderDuration('meditation')
    await user.clear(input)
    await user.type(input, '8{Enter}')
    expect(onChange).toHaveBeenLastCalledWith(8)
    expect(input).toHaveValue('8m')
  })

  it('ignores text it does not understand', async () => {
    const { user, input, onChange } = renderDuration('work', 60)
    await user.clear(input)
    await user.type(input, 'lots')
    expect(screen.getByText('Type 45m or 1h 20m')).toBeInTheDocument()
    await user.tab()
    expect(onChange).not.toHaveBeenCalled()
    expect(input).toHaveValue('1h')
  })

  it('resets by typing zero', async () => {
    const { user, input, onChange } = renderDuration('work', 60)
    await user.clear(input)
    await user.type(input, '0{Enter}')
    expect(onChange).toHaveBeenLastCalledWith(0)
    expect(screen.getByRole('button', { name: '−15m' })).toBeDisabled()
  })
})

describe('SleepCard', () => {
  it('saves once both times exist and shows the total', () => {
    const onChange = vi.fn()
    renderUI(
      <Stateful<Day['sleep']> initial={null} onChange={onChange}>
        {(sleep, change) => <SleepCard sleep={sleep} readOnly={false} onChange={change} />}
      </Stateful>,
    )

    fireEvent.change(screen.getByLabelText('Bedtime'), { target: { value: '20:42' } })
    expect(onChange).not.toHaveBeenCalled()

    fireEvent.change(screen.getByLabelText('Wake up'), { target: { value: '05:09' } })
    expect(onChange).toHaveBeenCalledWith({ start: '20:42', end: '05:09' })
    expect(screen.getByRole('status')).toHaveTextContent('8h 27m')
  })

  it('clears a night', async () => {
    const onChange = vi.fn()
    const { user } = renderUI(
      <SleepCard sleep={{ start: '23:00', end: '07:00' }} readOnly={false} onChange={onChange} />,
    )
    await user.click(screen.getByRole('button', { name: 'Clear' }))
    expect(onChange).toHaveBeenCalledWith(null)
  })
})

describe('EatCard', () => {
  it('rates a meal with one tap and undoes it with another', async () => {
    const onChange = vi.fn()
    const { user } = renderUI(
      <Stateful<Meals> initial={{ breakfast: null, lunch: null, dinner: null }} onChange={onChange}>
        {(meals, change) => <EatCard meals={meals} readOnly={false} onChange={change} />}
      </Stateful>,
    )
    const healthy = screen.getAllByRole('button', { name: 'Healthy' })[1]!

    await user.click(healthy)
    expect(onChange).toHaveBeenLastCalledWith({ breakfast: null, lunch: 'good', dinner: null })
    expect(healthy).toHaveAttribute('aria-pressed', 'true')

    await user.click(healthy)
    expect(onChange).toHaveBeenLastCalledWith({ breakfast: null, lunch: null, dinner: null })
  })
})

describe('ActivityCard', () => {
  it('checks and takes an optional note', async () => {
    const onToggle = vi.fn()
    const onNote = vi.fn()
    const card = (done: boolean) => (
      <ActivityCard done={done} note="" readOnly={false} onToggle={onToggle} onNote={onNote} />
    )
    const { user, rerender } = renderUI(card(false))
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Did you move today?' }))
    expect(onToggle).toHaveBeenCalledWith(true)

    rerender(card(true))
    await user.type(screen.getByRole('textbox'), 'Gym{Enter}')
    expect(onNote).toHaveBeenCalledExactlyOnceWith('Gym')
  })

  it('cannot be changed when read only', () => {
    renderUI(
      <ActivityCard done readOnly note="Run" onToggle={vi.fn()} onNote={vi.fn()} />,
    )
    expect(screen.getByRole('button', { name: 'Done' })).toBeDisabled()
    expect(screen.getByRole('textbox')).toBeDisabled()
  })
})

describe('ProofButton', () => {
  it('picks a screenshot', async () => {
    const onAdd = vi.fn()
    const { user } = renderUI(
      <ProofButton src={null} readOnly={false} onAdd={onAdd} onRemove={vi.fn()} />,
    )
    const file = new File(['x'], 'sleep.png', { type: 'image/png' })
    await user.upload(screen.getByLabelText('Add screenshot'), file)
    expect(onAdd).toHaveBeenCalledWith(file)
  })

  it('lets the partner view but not remove', async () => {
    const { user } = renderUI(
      <ProofButton src="/proof.webp" readOnly onAdd={vi.fn()} onRemove={vi.fn()} />,
    )
    await user.click(screen.getByRole('button', { name: 'View screenshot' }))
    expect(screen.getByRole('img')).toHaveAttribute('src', '/proof.webp')
    expect(screen.queryByRole('button', { name: 'Remove' })).not.toBeInTheDocument()
  })
})

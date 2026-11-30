import { screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { renderUI } from '../test/render'
import { PlanCard } from './PlanCard'

// Gives the card the state its parent normally holds.
function Stateful({ onWrite = vi.fn(), onToggle = vi.fn(), initial = '', past = false }) {
  const [plan, setPlan] = useState(initial)
  const [done, setDone] = useState(false)
  return (
    <PlanCard
      plan={plan}
      done={done}
      past={past}
      readOnly={false}
      onWrite={(next) => {
        setPlan(next)
        onWrite(next)
      }}
      onToggle={(next) => {
        setDone(next)
        onToggle(next)
      }}
    />
  )
}

const field = () => screen.getByRole('textbox')
const query = (name: string) => screen.queryByRole('button', { name })

describe('PlanCard', () => {
  it('asks what you will do, saves on Enter and then offers the check', async () => {
    const onWrite = vi.fn()
    const { user } = renderUI(<Stateful onWrite={onWrite} />)
    expect(field()).toHaveAttribute('placeholder', 'What will you get done today?')
    expect(query('Did you do it?')).not.toBeInTheDocument()

    await user.type(field(), '  Finish the report {Enter}')

    expect(onWrite).toHaveBeenCalledExactlyOnceWith('Finish the report')
    expect(field()).toHaveValue('Finish the report')
    expect(query('Did you do it?')).toBeInTheDocument()
    expect(screen.getByText('Not checked yet')).toBeInTheDocument()
  })

  it('checks and unchecks like the activity button', async () => {
    const onToggle = vi.fn()
    const { user } = renderUI(<Stateful initial="Study" onToggle={onToggle} />)

    await user.click(query('Did you do it?')!)
    expect(onToggle).toHaveBeenLastCalledWith(true)
    expect(query('Done')).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByText('Not checked yet')).not.toBeInTheDocument()

    await user.click(query('Done')!)
    expect(onToggle).toHaveBeenLastCalledWith(false)
    expect(screen.getByText('Not checked yet')).toBeInTheDocument()
  })

  it('says when a past plan was never checked', () => {
    renderUI(<Stateful initial="Study" past />)
    expect(screen.getByText('Written, not checked')).toBeInTheDocument()
  })

  it('asks about the plan on a past day', () => {
    renderUI(<Stateful past />)
    expect(field()).toHaveAttribute('placeholder', 'What was your plan?')
  })

  it('warns only when space is running out, and stops at 120', async () => {
    const { user } = renderUI(<Stateful />)
    await user.type(field(), 'a'.repeat(99))
    expect(screen.queryByText(/left/)).not.toBeInTheDocument()

    await user.type(field(), 'a')
    expect(screen.getByText('20 characters left')).toBeInTheDocument()

    await user.type(field(), 'a'.repeat(30))
    expect(field()).toHaveValue('a'.repeat(120))
    expect(screen.getByText('0 characters left')).toBeInTheDocument()
  })

  it("shows the partner's plan without letting you change it", () => {
    renderUI(
      <PlanCard plan="Study" done={false} past={false} readOnly onWrite={vi.fn()} onToggle={vi.fn()} />,
    )
    expect(screen.getByText('Study')).toBeInTheDocument()
    expect(screen.getByText('Not checked yet')).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('says when the partner has no plan', () => {
    renderUI(
      <PlanCard plan="" done={false} past readOnly onWrite={vi.fn()} onToggle={vi.fn()} />,
    )
    expect(screen.getByText('No plan written')).toBeInTheDocument()
  })
})

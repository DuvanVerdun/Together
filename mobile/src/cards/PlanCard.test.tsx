import { useState } from 'react'
import { screen } from '@testing-library/react-native'
import { renderUI } from '../../test/render'
import { PlanCard } from './PlanCard'

function Stateful({ onWrite = jest.fn(), onToggle = jest.fn(), initial = '', past = false }) {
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

const field = () => screen.getByLabelText(/What (will you get done today|was your plan)\?/)
const query = (name: string) => screen.queryByRole('button', { name })

describe('PlanCard', () => {
  it('asks what you will do, saves when you leave the box and then offers the check', async () => {
    const onWrite = jest.fn()
    const { user } = await renderUI(<Stateful onWrite={onWrite} />)
    expect(field().props.placeholder).toBe('What will you get done today?')
    expect(query('Did you do it?')).toBeNull()

    await user.type(field(), '  Finish the report ')

    expect(onWrite).toHaveBeenCalledTimes(1)
    expect(onWrite).toHaveBeenCalledWith('Finish the report')
    expect(field().props.value).toBe('Finish the report')
    expect(query('Did you do it?')).toBeTruthy()
    expect(screen.getByText('Not checked yet')).toBeTruthy()
  })

  it('checks and unchecks like the activity button', async () => {
    const onToggle = jest.fn()
    const { user } = await renderUI(<Stateful initial="Study" onToggle={onToggle} />)

    await user.press(query('Did you do it?')!)
    expect(onToggle).toHaveBeenLastCalledWith(true)
    expect(screen.getByRole('button', { name: 'Done', selected: true })).toBeTruthy()
    expect(screen.queryByText('Not checked yet')).toBeNull()

    await user.press(query('Done')!)
    expect(onToggle).toHaveBeenLastCalledWith(false)
    expect(screen.getByText('Not checked yet')).toBeTruthy()
  })

  it('says when a past plan was never checked', async () => {
    await renderUI(<Stateful initial="Study" past />)
    expect(screen.getByText('Written, not checked')).toBeTruthy()
  })

  it('asks about the plan on a past day', async () => {
    await renderUI(<Stateful past />)
    expect(field().props.placeholder).toBe('What was your plan?')
  })

  it('warns only when space is running out, and stops at 120', async () => {
    const { user } = await renderUI(<Stateful />)
    await user.type(field(), 'a'.repeat(99), { skipBlur: true })
    expect(screen.queryByText(/left/)).toBeNull()

    await user.type(field(), 'a', { skipBlur: true })
    expect(screen.getByText('20 characters left')).toBeTruthy()
    expect(field().props.maxLength).toBe(120)
  })

  it('keeps a plan on one line', async () => {
    const { user } = await renderUI(<Stateful />)
    await user.type(field(), 'one\ntwo')
    expect(field().props.value).toBe('one two')
  })

  it("shows the partner's plan without letting you change it", async () => {
    await renderUI(
      <PlanCard
        plan="Study"
        done={false}
        past={false}
        readOnly
        onWrite={jest.fn()}
        onToggle={jest.fn()}
      />,
    )
    expect(screen.getByText('Study')).toBeTruthy()
    expect(screen.getByText('Not checked yet')).toBeTruthy()
    expect(screen.queryByLabelText(/What will you get done/)).toBeNull()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('says when the partner has no plan', async () => {
    await renderUI(
      <PlanCard plan="" done={false} past readOnly onWrite={jest.fn()} onToggle={jest.fn()} />,
    )
    expect(screen.getByText('No plan written')).toBeTruthy()
  })
})

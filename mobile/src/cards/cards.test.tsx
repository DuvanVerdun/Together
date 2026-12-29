import { useState, type ReactNode } from 'react'
import { act, fireEvent, screen } from '@testing-library/react-native'
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker'
import type { Day, Meals } from '@shared/day'
import { renderUI } from '../../test/render'
import { pickImage } from '../image'
import { ActivityCard } from './ActivityCard'
import { EatCard } from './EatCard'
import { MeditationCard } from './MeditationCard'
import { ProofButton } from './ProofButton'
import { SleepCard } from './SleepCard'

jest.mock('@react-native-community/datetimepicker', () => ({ DateTimePickerAndroid: { open: jest.fn() } }))
jest.mock('../image', () => ({ pickImage: jest.fn() }))

function Stateful<T>(props: {
  initial: T
  onChange: (value: T) => void
  children: (value: T, change: (value: T) => void) => ReactNode
}) {
  const [value, setValue] = useState(props.initial)
  return props.children(value, (next) => {
    setValue(next)
    props.onChange(next)
  })
}

const meditationField = () => screen.getAllByLabelText('Meditation').find((node) => 'value' in node.props)!

/** Replaces the whole text, like a person does after the field selects it on focus. */
async function enter(text: string, leave = true) {
  await fireEvent(meditationField(), 'focus')
  await fireEvent.changeText(meditationField(), text)
  if (leave) await fireEvent(meditationField(), 'blur')
}

async function renderMeditation(initial = 0) {
  const onChange = jest.fn()
  const view = await renderUI(
    <Stateful initial={initial} onChange={onChange}>
      {(minutes, change) => <MeditationCard minutes={minutes} readOnly={false} onChange={change} />}
    </Stateful>,
  )
  return { ...view, onChange, input: meditationField }
}

describe('meditation countdown', () => {
  it('sets a time with the chips and starts it', async () => {
    const meditation = { countdown: null, secondsLeft: 0, start: jest.fn(), stop: jest.fn() }
    const { user } = await renderUI(
      <MeditationCard
        minutes={0}
        readOnly={false}
        onChange={jest.fn()}
        timer={{ date: '2026-03-10', meditation }}
      />,
    )
    await user.press(screen.getByRole('button', { name: '+10m' }))
    await user.press(screen.getByRole('button', { name: 'Start 10m' }))
    expect(meditation.start).toHaveBeenCalledWith('2026-03-10', 10)
  })
})

describe('MeditationCard', () => {
  it('adds and removes time with one tap', async () => {
    const { user, input } = await renderMeditation()
    await user.press(screen.getByRole('button', { name: '+10m' }))
    await user.press(screen.getByRole('button', { name: '+5m' }))
    await user.press(screen.getByRole('button', { name: '−1m' }))
    expect(input().props.value).toBe('14m')
  })

  it('accepts a typed amount', async () => {
    const { input, onChange } = await renderMeditation()
    await enter('8')
    expect(onChange).toHaveBeenLastCalledWith(8)
    expect(input().props.value).toBe('8m')
  })

  it('ignores text it does not understand', async () => {
    const { input, onChange } = await renderMeditation(60)
    await enter('lots', false)
    expect(screen.getByText('Type 8 or 1h 20m')).toBeTruthy()
    await fireEvent(input(), 'blur')
    expect(input().props.value).toBe('1h')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('resets by typing zero', async () => {
    const { onChange } = await renderMeditation(60)
    await enter('0')
    expect(onChange).toHaveBeenLastCalledWith(0)
    expect(screen.getByRole('button', { name: '−1m' }).props.accessibilityState.disabled).toBe(true)
  })

  it("shows the partner's time without chips", async () => {
    await renderUI(<MeditationCard minutes={20} readOnly onChange={jest.fn()} />)
    expect(screen.queryByRole('button')).toBeNull()
    expect(meditationField().props.value).toBe('20m')
  })
})

describe('SleepCard', () => {
  const pick = async (clock: string) => {
    const [hours = 0, minutes = 0] = clock.split(':').map(Number)
    const open = jest.mocked(DateTimePickerAndroid.open)
    const props = open.mock.calls.at(-1)![0]
    await act(async () => {
      props.onValueChange?.({ nativeEvent: { timestamp: 0, utcOffset: 0 } }, new Date(2026, 11, 15, hours, minutes))
    })
  }

  it('saves once both times exist and shows the total', async () => {
    const onChange = jest.fn()
    const { user } = await renderUI(
      <Stateful<Day['sleep']> initial={null} onChange={onChange}>
        {(sleep, change) => <SleepCard sleep={sleep} readOnly={false} onChange={change} />}
      </Stateful>,
    )

    await user.press(screen.getByRole('button', { name: 'Bedtime' }))
    await pick('20:42')
    expect(onChange).not.toHaveBeenCalled()

    await user.press(screen.getByRole('button', { name: 'Wake up' }))
    await pick('05:09')
    expect(onChange).toHaveBeenCalledWith({ start: '20:42', end: '05:09' })
    expect(await screen.findByText('8h 27m')).toBeTruthy()
  })

  it('clears a night', async () => {
    const onChange = jest.fn()
    const { user } = await renderUI(
      <SleepCard sleep={{ start: '23:00', end: '07:00' }} readOnly={false} onChange={onChange} />,
    )
    await user.press(screen.getByRole('button', { name: 'Clear' }))
    expect(onChange).toHaveBeenCalledWith(null)
  })

  it("only shows the partner's night", async () => {
    await renderUI(<SleepCard sleep={{ start: '23:00', end: '07:00' }} readOnly onChange={jest.fn()} />)
    expect(screen.getByText('8h')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Bedtime' }).props.accessibilityState.disabled).toBe(true)
  })
})

describe('EatCard', () => {
  it('rates a meal with one tap and undoes it with another', async () => {
    const onChange = jest.fn()
    const { user } = await renderUI(
      <Stateful<Meals> initial={{ breakfast: null, lunch: null, dinner: null }} onChange={onChange}>
        {(meals, change) => <EatCard
          meals={meals}
          snacks={{ morningSnack: null, snack: null }}
          readOnly={false}
          onChange={change}
          onSnacks={() => {}}
        />}
      </Stateful>,
    )

    await user.press(screen.getByRole('button', { name: 'Lunch: Healthy' }))
    expect(onChange).toHaveBeenLastCalledWith({ breakfast: null, lunch: 'good', dinner: null })
    expect(screen.getByRole('button', { name: 'Lunch: Healthy', selected: true })).toBeTruthy()

    await user.press(screen.getByRole('button', { name: 'Lunch: Healthy' }))
    expect(onChange).toHaveBeenLastCalledWith({ breakfast: null, lunch: null, dinner: null })
  })
})

describe('ActivityCard', () => {
  it('checks and takes an optional note', async () => {
    const onToggle = jest.fn()
    const onNote = jest.fn()
    const card = (done: boolean) => (
      <ActivityCard done={done} note="" readOnly={false} onToggle={onToggle} onNote={onNote} />
    )
    const { user, rerenderUI } = await renderUI(card(false))
    expect(screen.queryByLabelText('What? (Gym, Run…)')).toBeNull()

    await user.press(screen.getByRole('button', { name: 'Did you move today?' }))
    expect(onToggle).toHaveBeenCalledWith(true)

    await rerenderUI(card(true))
    await user.type(screen.getByLabelText('What? (Gym, Run…)'), 'Gym')
    expect(onNote).toHaveBeenCalledTimes(1)
    expect(onNote).toHaveBeenCalledWith('Gym')
  })

  it('cannot be changed when read only', async () => {
    await renderUI(<ActivityCard done readOnly note="Run" onToggle={jest.fn()} onNote={jest.fn()} />)
    expect(screen.getByRole('button', { name: 'Done' }).props.accessibilityState.disabled).toBe(true)
    expect(screen.getByLabelText('What? (Gym, Run…)').props.editable).toBe(false)
  })
})

describe('ProofButton', () => {
  it('picks a screenshot', async () => {
    const onAdd = jest.fn()
    const picked = { uri: 'file:///sleep.png', width: 100, height: 200 }
    jest.mocked(pickImage).mockResolvedValue(picked)
    const { user } = await renderUI(<ProofButton src={null} readOnly={false} onAdd={onAdd} onRemove={jest.fn()} />)

    await user.press(screen.getByRole('button', { name: 'Add screenshot' }))

    expect(onAdd).toHaveBeenCalledWith(picked)
  })

  it('does nothing when the gallery is closed without a choice', async () => {
    const onAdd = jest.fn()
    jest.mocked(pickImage).mockResolvedValue(null)
    const { user } = await renderUI(<ProofButton src={null} readOnly={false} onAdd={onAdd} onRemove={jest.fn()} />)

    await user.press(screen.getByRole('button', { name: 'Add screenshot' }))

    expect(onAdd).not.toHaveBeenCalled()
  })

  it('lets the partner view but not remove', async () => {
    const { user } = await renderUI(
      <ProofButton src="https://x.test/proof.webp" readOnly onAdd={jest.fn()} onRemove={jest.fn()} />,
    )
    await user.press(screen.getByRole('button', { name: 'View screenshot' }))
    expect(screen.getAllByLabelText('View screenshot').find((node) => node.type === 'Image')!.props.source).toEqual({ uri: 'https://x.test/proof.webp' })
    expect(screen.queryByRole('button', { name: 'Remove' })).toBeNull()
  })

  it('lets you remove your own', async () => {
    const onRemove = jest.fn()
    const { user } = await renderUI(
      <ProofButton src="https://x.test/proof.webp" readOnly={false} onAdd={jest.fn()} onRemove={onRemove} />,
    )
    await user.press(screen.getByRole('button', { name: 'View screenshot' }))
    await user.press(screen.getByRole('button', { name: 'Remove' }))
    expect(onRemove).toHaveBeenCalledTimes(1)
  })
})

import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { HABITS, MEAL_RATINGS } from '../shared/day'
import { Icon, ICON_NAMES } from './Icon'

describe('Icon', () => {
  it('has a drawing for every habit and meal rating', () => {
    expect(ICON_NAMES).toEqual(expect.arrayContaining([...HABITS, ...MEAL_RATINGS]))
  })

  it.each(ICON_NAMES)('draws "%s" in the text color, hidden from screen readers', (name) => {
    const svg = render(<Icon name={name} />).container.querySelector('svg')!
    expect(svg).toHaveAttribute('stroke', 'currentColor')
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg.childElementCount).toBeGreaterThan(0)
  })
})

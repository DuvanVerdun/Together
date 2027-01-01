import {
  emptyDay,
  FOODS,
  isDone,
  isSnack,
  MEAL_RATINGS,
  rateFood,
  ratingOf,
  SNACK_RATINGS,
  type DayPatch,
  type Meals,
  type Snacks,
} from '../../shared/day'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import { Card } from './Card'

interface Props {
  meals: Meals
  snacks: Snacks
  readOnly: boolean
  onChange: (patch: Pick<DayPatch, 'meals' | 'snacks'>) => void
}

/** One tap per meal: healthy, junk or skipped. Snacks are optional and cannot be skipped. */
export function EatCard({ meals, snacks, readOnly, onChange }: Props) {
  const { t } = usePrefs()
  const day = { ...emptyDay(''), meals, snacks }
  return (
    <Card habit="eat" done={isDone(day, 'eat')} readOnly={readOnly}>
      <div className="meal-row meal-head" aria-hidden>
        <span />
        {MEAL_RATINGS.map((rating) => (
          <span key={rating}>{t.ratings[rating]}</span>
        ))}
      </div>
      {FOODS.map((food) => (
        <div className="meal-row" role="group" aria-label={t.meals[food]} key={food}>
          <span>{t.meals[food]}</span>
          {(isSnack(food) ? SNACK_RATINGS : MEAL_RATINGS).map((rating) => (
            <button
              key={rating}
              className="chip"
              aria-label={t.ratings[rating]}
              title={t.ratings[rating]}
              aria-pressed={ratingOf(day, food) === rating}
              onClick={() => onChange(rateFood(day, food, rating))}
            >
              <Icon name={rating} />
            </button>
          ))}
        </div>
      ))}
    </Card>
  )
}

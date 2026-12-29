import {
  emptyDay,
  FOODS,
  isDone,
  MEAL_RATINGS,
  SNACK_RATINGS,
  type Food,
  type MealRating,
  type Meals,
  type Snack,
  type Snacks,
} from '../../shared/day'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import { Card } from './Card'

interface Props {
  meals: Meals
  snacks: Snacks
  readOnly: boolean
  onChange: (meals: Meals) => void
  onSnacks: (snacks: Snacks) => void
}

const isSnack = (food: Food): food is Snack => food === 'morningSnack' || food === 'snack'

/** One tap per meal: healthy, junk or skipped. Snacks are optional and cannot be skipped. */
export function EatCard({ meals, snacks, readOnly, onChange, onSnacks }: Props) {
  const { t } = usePrefs()
  const rate = (food: Food, rating: MealRating) => {
    if (isSnack(food)) {
      const value = rating === 'skipped' || snacks[food] === rating ? null : rating
      onSnacks({ ...snacks, [food]: value })
    } else onChange({ ...meals, [food]: meals[food] === rating ? null : rating })
  }
  return (
    <Card habit="eat" done={isDone({ ...emptyDay(''), meals }, 'eat')} readOnly={readOnly}>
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
              aria-pressed={(isSnack(food) ? snacks[food] : meals[food]) === rating}
              onClick={() => rate(food, rating)}
            >
              <Icon name={rating} />
            </button>
          ))}
        </div>
      ))}
    </Card>
  )
}

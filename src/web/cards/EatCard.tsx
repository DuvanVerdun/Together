import { emptyDay, isDone, MEAL_RATINGS, MEALS, type Meals } from '../../shared/day'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import { Card } from './Card'

interface Props {
  meals: Meals
  readOnly: boolean
  onChange: (meals: Meals) => void
}

/** One tap per meal: healthy, junk or skipped. */
export function EatCard({ meals, readOnly, onChange }: Props) {
  const { t } = usePrefs()
  return (
    <Card habit="eat" done={isDone({ ...emptyDay(''), meals }, 'eat')} readOnly={readOnly}>
      <div className="meal-row meal-head" aria-hidden>
        <span />
        {MEAL_RATINGS.map((rating) => (
          <span key={rating}>{t.ratings[rating]}</span>
        ))}
      </div>
      {MEALS.map((meal) => (
        <div className="meal-row" role="group" aria-label={t.meals[meal]} key={meal}>
          <span>{t.meals[meal]}</span>
          {MEAL_RATINGS.map((rating) => (
            <button
              key={rating}
              className="chip"
              aria-label={t.ratings[rating]}
              title={t.ratings[rating]}
              aria-pressed={meals[meal] === rating}
              onClick={() => onChange({ ...meals, [meal]: meals[meal] === rating ? null : rating })}
            >
              <Icon name={rating} />
            </button>
          ))}
        </div>
      ))}
    </Card>
  )
}

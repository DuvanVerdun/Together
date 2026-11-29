// No calories: one tap per meal says whether it was healthy, junk or skipped.
import { emptyDay, isDone, MEAL_RATINGS, MEALS, type Meals } from '../../shared/day'
import { RATING_ICONS } from '../i18n'
import { usePrefs } from '../prefs'
import { Card } from './Card'

interface Props {
  meals: Meals
  readOnly: boolean
  onChange: (meals: Meals) => void
}

export function EatCard({ meals, readOnly, onChange }: Props) {
  const { t } = usePrefs()
  return (
    <Card habit="eat" done={isDone({ ...emptyDay(''), meals }, 'eat')} readOnly={readOnly}>
      {MEALS.map((meal) => (
        <div className="meal" role="group" aria-label={t.meals[meal]} key={meal}>
          <span>{t.meals[meal]}</span>
          <div className="meal-options">
            {MEAL_RATINGS.map((rating) => (
              <button
                key={rating}
                aria-pressed={meals[meal] === rating}
                // Tapping the selected one again removes it.
                onClick={() => onChange({ ...meals, [meal]: meals[meal] === rating ? null : rating })}
              >
                <span aria-hidden>{RATING_ICONS[rating]}</span>
                {t.ratings[rating]}
              </button>
            ))}
          </div>
        </div>
      ))}
    </Card>
  )
}

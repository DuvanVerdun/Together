import { View } from 'react-native'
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
} from '@shared/day'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import { Chip, Text } from '../ui'
import { Card } from './Card'

interface Props {
  meals: Meals
  snacks: Snacks
  readOnly: boolean
  onChange: (meals: Meals) => void
  onSnacks: (snacks: Snacks) => void
}

const isSnack = (food: Food): food is Snack => food === 'morningSnack' || food === 'snack'

const CHIP_WIDTH = 62

/** One tap per meal: healthy, junk or skipped. Snacks are optional and cannot be skipped. */
export function EatCard({ meals, snacks, readOnly, onChange, onSnacks }: Props) {
  const { t, theme } = usePrefs()
  const rate = (food: Food, rating: MealRating) => {
    if (isSnack(food)) {
      const value = rating === 'skipped' || snacks[food] === rating ? null : rating
      onSnacks({ ...snacks, [food]: value })
    } else onChange({ ...meals, [food]: meals[food] === rating ? null : rating })
  }
  return (
    <Card habit="eat" done={isDone({ ...emptyDay(''), meals }, 'eat')}>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: -4 }}>
        <View style={{ flex: 1 }} />
        {MEAL_RATINGS.map((rating) => (
          <Text
            key={rating}
            size={11}
            tone="muted"
            align="center"
            style={{ width: CHIP_WIDTH }}
            numberOfLines={1}
          >
            {t.ratings[rating]}
          </Text>
        ))}
      </View>
      {FOODS.map((food) => (
        <View key={food} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={{ flex: 1 }} numberOfLines={1}>
            {t.meals[food]}
          </Text>
          {(isSnack(food) ? SNACK_RATINGS : MEAL_RATINGS).map((rating) => {
            const on = (isSnack(food) ? snacks[food] : meals[food]) === rating
            return (
              <Chip
                key={rating}
                on={on}
                locked={readOnly}
                label={`${t.meals[food]}: ${t.ratings[rating]}`}
                style={{ width: CHIP_WIDTH }}
                onPress={() => rate(food, rating)}
              >
                <Icon name={rating} color={on ? theme.accentInk : theme.muted} />
              </Chip>
            )
          })}
          {isSnack(food) && <View style={{ width: CHIP_WIDTH }} />}
        </View>
      ))}
    </Card>
  )
}

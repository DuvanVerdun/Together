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
} from '@shared/day'
import { View } from 'react-native'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import { Chip, Text } from '../ui'
import { Card } from './Card'

interface Props {
  meals: Meals
  snacks: Snacks
  readOnly: boolean
  onChange: (patch: Pick<DayPatch, 'meals' | 'snacks'>) => void
}

const CHIP_WIDTH = 62

/** One tap per meal: healthy, junk or skipped. Snacks are optional and cannot be skipped. */
export function EatCard({ meals, snacks, readOnly, onChange }: Props) {
  const { t, theme } = usePrefs()
  const day = { ...emptyDay(''), meals, snacks }
  return (
    <Card habit="eat" done={isDone(day, 'eat')}>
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
            const on = ratingOf(day, food) === rating
            return (
              <Chip
                key={rating}
                on={on}
                locked={readOnly}
                label={`${t.meals[food]}: ${t.ratings[rating]}`}
                style={{ width: CHIP_WIDTH }}
                onPress={() => onChange(rateFood(day, food, rating))}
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

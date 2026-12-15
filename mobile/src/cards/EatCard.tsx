import { View } from 'react-native'
import { emptyDay, isDone, MEAL_RATINGS, MEALS, type Meals } from '@shared/day'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import { Chip, Text } from '../ui'
import { Card } from './Card'

interface Props {
  meals: Meals
  readOnly: boolean
  onChange: (meals: Meals) => void
}

const CHIP_WIDTH = 62

/** One tap per meal: healthy, junk or skipped. */
export function EatCard({ meals, readOnly, onChange }: Props) {
  const { t, theme } = usePrefs()
  return (
    <Card habit="eat" done={isDone({ ...emptyDay(''), meals }, 'eat')}>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: -4 }}>
        <View style={{ flex: 1 }} />
        {MEAL_RATINGS.map((rating) => (
          <Text key={rating} size={11} tone="muted" align="center" style={{ width: CHIP_WIDTH }} numberOfLines={1}>
            {t.ratings[rating]}
          </Text>
        ))}
      </View>
      {MEALS.map((meal) => (
        <View key={meal} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={{ flex: 1 }} numberOfLines={1}>
            {t.meals[meal]}
          </Text>
          {MEAL_RATINGS.map((rating) => {
            const on = meals[meal] === rating
            return (
              <Chip
                key={rating}
                on={on}
                locked={readOnly}
                label={`${t.meals[meal]}: ${t.ratings[rating]}`}
                style={{ width: CHIP_WIDTH }}
                onPress={() => onChange({ ...meals, [meal]: on ? null : rating })}
              >
                <Icon name={rating} color={on ? theme.accentInk : theme.muted} />
              </Chip>
            )
          })}
        </View>
      ))}
    </Card>
  )
}

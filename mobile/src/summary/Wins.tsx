import type { ViewProps } from '@client/summary/period'
import { winsOf, type Tile } from '@client/summary/wins'
import type { DaysByDate } from '@shared/stats'
import { View } from 'react-native'
import { Badge } from '../cards/Card'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import { Meter, Rule, SERIF_MEDIUM, Text } from '../ui'
import { Hero, Panel, Sub } from './charts'

/** Everything you have earned since the start. */
export function Wins({ partner, ...view }: ViewProps & { partner: DaysByDate }) {
  const { t, theme, language } = usePrefs()
  const wins = winsOf(view, partner, t, language)

  return (
    <View style={{ gap: 12 }}>
      <TileRow tiles={wins.tiles.slice(0, 2)} />
      <TileRow tiles={wins.tiles.slice(2)} />
      <TileRow tiles={wins.journal} />

      <Panel title={t.insights.nextMilestones}>
        <View style={{ gap: 18 }}>
          {wins.tracks.map((track) => {
            return (
              <View
                key={track.name}
                accessibilityLabel={track.name}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
              >
                <Badge icon={track.icon} done={false} earned={track.earned > 0} />
                <View style={{ flex: 1, gap: 5 }}>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'baseline',
                      justifyContent: 'space-between',
                      gap: 8,
                    }}
                  >
                    <Text>{track.name}</Text>
                    <Text size={17} weight={700}>
                      {track.value}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row' }}>
                    <Meter share={track.progress} height={6} />
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View style={{ flexDirection: 'row', gap: 5 }}>
                      {track.steps.map((step, index) => (
                        <View
                          key={step}
                          style={{
                            width: 7,
                            height: 7,
                            borderRadius: 1.5,
                            transform: [{ rotate: '45deg' }],
                            backgroundColor: index < track.earned ? theme.accent : theme.line,
                          }}
                        />
                      ))}
                    </View>
                    <Text size={12} tone="muted" style={{ flex: 1 }}>
                      {track.next}
                    </Text>
                  </View>
                </View>
              </View>
            )
          })}
        </View>
      </Panel>

      <Panel title={t.insights.bests} icon="crown">
        <View>
          {wins.bests.map(({ name, value, detail }, index) => (
            <View key={name}>
              {index > 0 && <Rule />}
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  paddingVertical: 6,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text>{name}</Text>
                  {detail ? (
                    <Text size={11} tone="muted">
                      {detail}
                    </Text>
                  ) : null}
                </View>
                <Text display weight={500} size={22}>
                  {value}
                </Text>
              </View>
            </View>
          ))}
        </View>
        <Text size={12} weight={500} tone="muted" style={{ marginTop: 6 }}>
          {t.insights.bestStreaks}
        </Text>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {wins.streaks.map(({ habit, days, label }) => {
            return (
              <View
                key={habit}
                accessibilityLabel={label}
                style={{
                  flex: 1,
                  alignItems: 'center',
                  gap: 2,
                  paddingVertical: 8,
                  borderRadius: 12,
                  backgroundColor: theme.sunken,
                }}
              >
                <Icon name={habit} size={18} color={theme.accent} />
                <Text style={{ fontFamily: SERIF_MEDIUM, lineHeight: 26 }} size={22}>
                  {String(days)}
                </Text>
              </View>
            )
          })}
        </View>
      </Panel>
    </View>
  )
}

function TileRow({ tiles }: { tiles: Tile[] }) {
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      {tiles.map(({ icon, title, value, detail }) => (
        <View key={title} style={{ flex: 1 }}>
          <Panel title={title} icon={icon}>
            <Hero>{value}</Hero>
            <Sub tone="muted" small>
              {detail}
            </Sub>
          </Panel>
        </View>
      ))}
    </View>
  )
}

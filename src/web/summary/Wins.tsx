import type { ViewProps } from '../../client/summary/period'
import { winsOf, type Tile } from '../../client/summary/wins'
import type { DaysByDate } from '../../shared/stats'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import { Meter, Panel } from './charts'

/** Everything you have earned since the start. */
export function Wins({ partner, ...view }: ViewProps & { partner: DaysByDate }) {
  const { t, language } = usePrefs()
  const wins = winsOf(view, partner, t, language)

  return (
    <div className="bento wins">
      {wins.tiles.map((tile) => (
        <TilePanel key={tile.title} tile={tile} className="quarter" />
      ))}
      {wins.journal.map((tile) => (
        <TilePanel key={tile.title} tile={tile} className="half" />
      ))}

      <Panel title={t.insights.nextMilestones} className="two-thirds">
        <ul className="milestones">
          {wins.tracks.map((track) => {
            return (
              <li key={track.name} aria-label={track.name}>
                <span className="badge" data-earned={track.earned > 0}>
                  <Icon name={track.icon} />
                </span>
                <div>
                  <p>
                    <span>{track.name}</span>
                    <strong>{track.value}</strong>
                  </p>
                  <Meter share={track.progress} />
                  <p className="muted small">
                    <span className="stars" aria-hidden>
                      {track.steps.map((step, index) => (
                        <i key={step} data-on={index < track.earned} />
                      ))}
                    </span>
                    {track.next}
                  </p>
                </div>
              </li>
            )
          })}
        </ul>
      </Panel>

      <Panel title={t.insights.bests} icon="crown" className="third">
        <ul className="bests">
          {wins.bests.map(({ name, value, detail }) => (
            <li key={name}>
              <span>
                {name}
                {detail && <small>{detail}</small>}
              </span>
              <strong>{value}</strong>
            </li>
          ))}
        </ul>
        <h3>{t.insights.bestStreaks}</h3>
        <ul className="habit-bests">
          {wins.streaks.map(({ habit, days, label }) => {
            return (
              <li key={habit} aria-label={label} title={label}>
                <Icon name={habit} size={18} />
                <strong>{days}</strong>
              </li>
            )
          })}
        </ul>
      </Panel>
    </div>
  )
}

function TilePanel({ tile, className }: { tile: Tile; className: string }) {
  return (
    <Panel title={tile.title} icon={tile.icon} className={className}>
      <p className="hero-number">{tile.value}</p>
      <p className="muted small">{tile.detail}</p>
    </Panel>
  )
}

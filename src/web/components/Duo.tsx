import { type PublicUser } from '../../shared/day'
import { recentHabits } from '../../shared/stats'
import { AVATARS } from '../avatars'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import type { DaysApi } from '../useDays'
import { TeamFlame } from './People'

type Person = { user: PublicUser; history: DaysApi }

interface Props {
  people: [Person, Person]
  selected: string
  today: string
  onSelect: (userId: string) => void
}

/** Your streak together, then the two of you overlapped. The one on top is the one you are looking at. */
export function Duo({ people, selected, today, onSelect }: Props) {
  const { t } = usePrefs()
  const [first, second] = people
  const ready = people.every(({ history }) => history.state === 'ready')
  const scores = people.map(({ history }) => recentHabits(history.days, today))
  return (
    <div className="pair" role="group" aria-label={t.person}>
      <TeamFlame days={[first.history.days, second.history.days]} today={today} />
      <div className="pair-avatars">
        {people.map(({ user }, index) => {
          const crowned = ready && scores[index]! > scores[1 - index]!
          return (
            <button
              key={user.id}
              className="pal"
              aria-label={user.name}
              aria-pressed={user.id === selected}
              onClick={() => onSelect(user.id)}
            >
              <img src={AVATARS[user.id]} alt="" />
              {crowned && (
                <span className="crown" role="img" aria-label={t.crown} title={t.crown}>
                  <Icon name="crown" size={18} />
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

import type { Person } from '../../client/useDays'
import { hasCrown } from '../../shared/stats'
import { AVATARS } from '../avatars'
import { Icon } from '../Icon'
import { usePrefs } from '../prefs'
import { TeamFlame } from './People'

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
  return (
    <div className="pair" role="group" aria-label={t.person}>
      <TeamFlame days={[first.history.days, second.history.days]} today={today} />
      <div className="pair-avatars">
        {people.map(({ user, history }, index) => {
          const crowned = ready && hasCrown(history.days, people[1 - index]!.history.days, today)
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

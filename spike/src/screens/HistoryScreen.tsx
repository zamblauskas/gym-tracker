import type { Entry, Id, State } from '../data/model'
import { useStore } from '../data/store'
import { equipmentOf, exerciseOf, gymById, machineLabel, routineById, variantById, variationTag } from '../data/selectors'
import { relativeDay, shortDate } from '../data/format'
import { describe } from '../data/display'
import { Dotted, WorkoutNote, EquipmentLine, GymTag, Group, LargeTitle, NavActions, PrimaryButton, RoutineTag, Row, Screen } from '../ui'
import { notInSpike } from '../toast'
import { useNav } from '../nav'

export const HistoryScreen = () => {
  const state = useStore()
  const { push } = useNav()
  const sessions = [...state.sessions].sort((a, b) => b.date - a.date)
  return (
    <Screen>
      <LargeTitle title="History" />
      <Group>
        {sessions.map((s) => (
          <Row
            key={s.id}
            title={<RoutineTag name={routineById(state, s.routineId)?.name ?? 'Workout'} />}
            subtitle={<Dotted parts={[<GymTag name={gymById(state, s.gymId)?.name} />, shortDate(s.date), `${s.entries.length} exercises`]} />}
            right={<span className="text-[15px] text-muted">{relativeDay(s.date)}</span>}
            onClick={() => push({ name: 'session', sessionId: s.id })}
          />
        ))}
      </Group>
    </Screen>
  )
}

const EntryRow = ({ state, entry }: { state: State; entry: Entry }) => {
  const { push } = useNav()
  const v = variantById(state, entry.variantId)
  const type = v && equipmentOf(state, v)?.type
  if (!v || !type) return null
  return (
    <Row
      title={<span className="flex flex-col"><span>{exerciseOf(state, v)?.name}</span><span className="text-[15px] text-muted"><EquipmentLine name={machineLabel(state, v)} tag={variationTag(state, v)} /></span></span>}
      subtitle={<span className="flex flex-col gap-1.5"><span className="tabular">{describe(entry, exerciseOf(state, v), type).chips.join('  ·  ')}</span>{entry.notes && <WorkoutNote text={entry.notes} />}</span>}
      onClick={() => push({ name: 'variant', variantId: v.id })}
    />
  )
}

export const SessionScreen = ({ sessionId }: { sessionId: Id }) => {
  const state = useStore()
  const session = state.sessions.find((s) => s.id === sessionId)
  if (!session) return null
  return (
    <Screen right={<NavActions onEdit={() => notInSpike('Edit workout (notes, delete)')} />}>
      <LargeTitle title={<RoutineTag name={routineById(state, session.routineId)?.name ?? 'Workout'} />} subtitle={<Dotted parts={[<GymTag name={gymById(state, session.gymId)?.name} />, shortDate(session.date), session.bodyWeight !== undefined && `BW ${session.bodyWeight} kg`]} />} />
      <Group>{session.entries.map((entry) => <EntryRow key={entry.variantId} state={state} entry={entry} />)}</Group>
      <PrimaryButton onClick={() => notInSpike('Reopen workout')}>Reopen workout</PrimaryButton>
      <p className="-mt-3 text-center text-[13px] text-muted">It becomes the active workout again. Add or change sets, then finish.</p>
    </Screen>
  )
}

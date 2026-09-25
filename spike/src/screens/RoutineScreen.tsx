// Routine page. Ordered exercises. A routine is started only from Today.
// Nav bar: Edit = inline edit mode (name, drag, remove, archive) · + = add exercises (multi-select).
import { useState } from 'react'
import type { Id, Routine } from '../data/model'
import { useStore } from '../data/store'
import { exerciseById, muscleGroupById, programOfRoutine, routineById } from '../data/selectors'
import { ActionRow, Group, LargeTitle, NavActions, ProgramTag, Row, RoutineTag, Screen, TextField } from '../ui'
import { DragList } from '../components/DragList'
import { ExerciseMultiPicker } from '../components/ExerciseMultiPicker'
import { useNav } from '../nav'

export const RoutineScreen = ({ routineId }: { routineId: Id }) => {
  const state = useStore()
  const [editing, setEditing] = useState(false)
  const [adding, setAdding] = useState(false)
  const routine = routineById(state, routineId)
  if (!routine) return null
  const program = programOfRoutine(state, routineId)
  return (
    <Screen right={<NavActions onEdit={() => setEditing(!editing)} editing={editing} onAdd={() => setAdding(true)} addLabel="Add exercises" />}>
      {editing ? <RoutineEditor routine={routine} /> : <RoutineView routine={routine} />}
      {!editing && program && <p className="text-[13px] text-muted">In <ProgramTag name={program.name} />. Equipment is chosen at the gym when the workout starts.</p>}
      <ExerciseMultiPicker
        open={adding}
        onOpenChange={setAdding}
        existing={routine.exerciseIds}
        onAdd={(ids) => state.updateRoutine(routine.id, { exerciseIds: [...routine.exerciseIds, ...ids.filter((x) => !routine.exerciseIds.includes(x))] })}
      />
    </Screen>
  )
}

const RoutineView = ({ routine }: { routine: Routine }) => {
  const state = useStore()
  const { push } = useNav()
  return (
    <>
      <LargeTitle title={<RoutineTag name={routine.name} />} subtitle={`${routine.exerciseIds.length} exercises`} />
      <Group>
        {routine.exerciseIds.map((id, i) => {
          const e = exerciseById(state, id)
          return (
            <Row
              key={id}
              leading={<span className="w-5 text-[15px] font-semibold text-muted">{i + 1}</span>}
              title={e?.name}
              subtitle={e && muscleGroupById(state, e.muscleGroupId)?.name}
              onClick={() => push({ name: 'exercise', exerciseId: id })}
            />
          )
        })}
        {routine.exerciseIds.length === 0 && <Row title={<span className="text-muted">No exercises yet. Tap + to add.</span>} />}
      </Group>
    </>
  )
}

/** Inline edit mode: name, drag ≡ to reorder, ⊖ to remove, archive at the bottom. Saved as you go. */
const RoutineEditor = ({ routine }: { routine: Routine }) => {
  const state = useStore()
  const { pop } = useNav()
  const archive = () => {
    state.updateRoutine(routine.id, { archived: true })
    pop()
  }
  return (
    <>
      <TextField value={routine.name} onChange={(e) => state.updateRoutine(routine.id, { name: e.target.value })} aria-label="Routine name" />
      <DragList
        keys={routine.exerciseIds}
        onChange={(exerciseIds) => state.updateRoutine(routine.id, { exerciseIds })}
        canRemove={() => true}
        render={(id) => <span className="text-[17px]">{exerciseById(state, id)?.name}</span>}
      />
      <Group><ActionRow tone="move" label="Archive routine" onClick={archive} /></Group>
    </>
  )
}

// Program page. Ordered routines with "Next" marked. Active switch = shown on Today.
// Nav bar: Edit = inline edit mode (name, drag, remove, archive) · + = new routine.
import { useState } from 'react'
import type { Id, Program } from '../data/model'
import { useStore } from '../data/store'
import { nextRoutineIn, programById, routineById, routinesOf } from '../data/selectors'
import { ActionRow, Group, LargeTitle, NavActions, ProgramTag, PromptSheet, Row, RoutineTag, Screen, TextField, Toggle } from '../ui'
import { DragList } from '../components/DragList'
import { useNav } from '../nav'

export const ProgramScreen = ({ programId }: { programId: Id }) => {
  const state = useStore()
  const { push } = useNav()
  const [editing, setEditing] = useState(false)
  const [adding, setAdding] = useState(false)
  const program = programById(state, programId)
  if (!program) return null
  const create = (name: string) => {
    setAdding(false)
    push({ name: 'routine', routineId: state.addRoutine(programId, name) })
  }
  return (
    <Screen right={<NavActions onEdit={() => setEditing(!editing)} editing={editing} onAdd={() => setAdding(true)} addLabel="New routine" />}>
      {editing ? <ProgramEditor program={program} /> : <ProgramView program={program} />}
      <PromptSheet open={adding} onOpenChange={setAdding} title="New routine" placeholder="e.g. Push A" hint="Add exercises on the next page." onSubmit={create} />
    </Screen>
  )
}

const ProgramView = ({ program }: { program: Program }) => {
  const state = useStore()
  const { push } = useNav()
  const next = nextRoutineIn(state, program)
  const routines = routinesOf(state, program)
  return (
    <>
      <LargeTitle title={<ProgramTag name={program.name} />} subtitle={`${program.active ? 'Active' : 'Not active'} · ${routines.length} routines`} />
      <Group footer="Active programs show their next routine on Today. Several can be active, for example Gym and Home.">
        <div className="px-4 py-3">
          <Toggle on={program.active} onChange={(active) => state.updateProgram(program.id, { active })} label="Active" />
        </div>
      </Group>
      <Group header="Routines" footer="Next = the routine after the last one you finished. The order repeats.">
        {routines.map((r, i) => (
          <Row
            key={r.id}
            leading={<span className="w-5 text-[15px] font-semibold text-muted">{i + 1}</span>}
            title={<RoutineTag name={r.name} />}
            subtitle={`${r.exerciseIds.length} exercises`}
            right={program.active && r.id === next?.id && <span className="text-[13px] font-semibold text-accent">Next</span>}
            onClick={() => push({ name: 'routine', routineId: r.id })}
          />
        ))}
        {routines.length === 0 && <Row title={<span className="text-muted">No routines yet. Tap + to add.</span>} />}
      </Group>
    </>
  )
}

/** Inline edit mode: name, drag ≡ to reorder routines, ⊖ to remove (archives the routine), archive program. */
const ProgramEditor = ({ program }: { program: Program }) => {
  const state = useStore()
  const { pop } = useNav()
  const ids = routinesOf(state, program).map((r) => r.id)
  const change = (next: Id[]) => {
    ids.filter((id) => !next.includes(id)).forEach((id) => state.updateRoutine(id, { archived: true }))
    state.updateProgram(program.id, { routineIds: next })
  }
  const archive = () => {
    state.updateProgram(program.id, { archived: true, active: false })
    pop()
  }
  return (
    <>
      <TextField value={program.name} onChange={(e) => state.updateProgram(program.id, { name: e.target.value })} aria-label="Program name" />
      <DragList keys={ids} onChange={change} canRemove={() => true} render={(id) => <span className="text-[17px]">{routineById(state, id)?.name}</span>} />
      <p className="px-1 text-[13px] text-muted">Removing a routine archives it. Its history stays.</p>
      <Group><ActionRow tone="move" label="Archive program" onClick={archive} /></Group>
    </>
  )
}

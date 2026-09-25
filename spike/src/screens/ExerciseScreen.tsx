// The hub page. One section per gym (most recent use first), then free weights.
// Nav bar: Edit (this exercise) and + (add equipment; the sheet asks type, then gym if needed).
import { useState } from 'react'
import type { Exercise, Id, State } from '../data/model'
import { useStore } from '../data/store'
import { equipmentOf, exerciseById, exerciseHistory, exerciseSections, gymById, machineLabel, muscleGroupById, variationTag } from '../data/selectors'
import { ActionRow, AllGymsTag, EquipmentLine, EquipmentTitle, GymTag, Group, LargeTitle, NavActions, Row, Screen, Sheet } from '../ui'
import { LastTime } from '../components/GymEquipmentList'
import { SessionRow, useShowAll } from '../components/SessionRow'
import { describe } from '../data/display'
import { AddEquipmentSheet } from '../components/AddEquipmentSheet'
import { ExerciseFields } from '../components/ExerciseForm'
import { useNav } from '../nav'
import { notInSpike } from '../toast'

export const ExerciseScreen = ({ exerciseId }: { exerciseId: Id }) => {
  const state = useStore()
  const { push } = useNav()
  const [sheet, setSheet] = useState<'add' | 'edit' | null>(null)
  const exercise = exerciseById(state, exerciseId)
  if (!exercise) return null
  const sections = exerciseSections(state, exerciseId).filter((x) => x.items.length > 0)
  return (
    <Screen right={<NavActions onEdit={() => setSheet('edit')} onAdd={() => setSheet('add')} addLabel="Add equipment" />}>
      <LargeTitle title={exercise.name} subtitle={muscleGroupById(state, exercise.muscleGroupId)?.name} />
      {sections.length === 0 && <p className="text-[15px] text-muted">No equipment yet. Tap + to add a machine or free weights.</p>}
      {sections.map(({ gymId, title, items }) => (
        <Group key={gymId ?? 'shared'} header={gymId ? <GymTag name={title} /> : <AllGymsTag label="Free weights" />}>
          {items.map((v) => (
            <Row key={v.id} title={<EquipmentTitle name={machineLabel(state, v)} tag={variationTag(state, v)} />} right={<LastTime variant={v} />} onClick={() => push({ name: 'variant', variantId: v.id })} />
          ))}
        </Group>
      ))}
      <ExerciseHistory state={state} exerciseId={exerciseId} />
      {sheet === 'add' && (
        <AddEquipmentSheet
          exerciseId={exerciseId}
          open
          onOpenChange={(o) => !o && setSheet(null)}
          onAdded={(_, variantId) => push({ name: 'variant', variantId })}
        />
      )}
      <EditExerciseSheet exercise={exercise} open={sheet === 'edit'} onOpenChange={(o) => !o && setSheet(null)} />
    </Screen>
  )
}

type EditProps = { exercise: Exercise; open: boolean; onOpenChange: (open: boolean) => void }

const EditExerciseSheet = ({ exercise, open, onOpenChange }: EditProps) => {
  const state = useStore()
  const { pop } = useNav()
  const save = (fields: { name: string; muscleGroupId: Id }) => {
    state.updateExercise(exercise.id, fields)
    onOpenChange(false)
  }
  const archive = () => {
    state.archiveExercise(exercise.id)
    onOpenChange(false)
    pop()
  }
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Edit exercise">
      {open && <ExerciseFields initial={exercise} submitLabel="Save" onSubmit={save} />}
      <div className="divide-y divide-line overflow-hidden rounded-2xl bg-card-2">
        <Row title="Rest time" right={<span className="text-muted">Default (1:30)</span>} onClick={() => notInSpike('Rest time per exercise')} />
      </div>
      <div className="overflow-hidden rounded-2xl bg-card-2"><ActionRow tone="move" label="Archive exercise" onClick={archive} /></div>
      <p className="text-[13px] text-muted">Archive hides the exercise and its equipment. History stays.</p>
    </Sheet>
  )
}

/** Every session of this exercise, all equipment and gyms, newest first. Tap = that machine. */
const ExerciseHistory = ({ state, exerciseId }: { state: State; exerciseId: Id }) => {
  const { push } = useNav()
  const { visible, more } = useShowAll(exerciseHistory(state, exerciseId))
  if (visible.length === 0) return null
  return (
    <Group header="History">
      {visible.map(({ session, sets, segments, variant, notes }) => {
        const item = equipmentOf(state, variant)
        if (!item) return null
        return (
          <SessionRow
            key={`${session.id}-${variant.id}`}
            date={session.date}
            gymName={gymById(state, session.gymId)?.name}
            view={describe({ sets, segments }, exerciseById(state, exerciseId), item.type)}
            notes={notes}
            equipment={<EquipmentLine name={machineLabel(state, variant)} tag={variationTag(state, variant)} />}
            onClick={() => push({ name: 'variant', variantId: variant.id })}
          />
        )
      })}
      {more}
    </Group>
  )
}

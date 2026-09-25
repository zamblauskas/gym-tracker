// Sheets used inside a workout: exercise picker (swap/add), reorder, change gym, edit set, keep-for-next-time.
import { useState } from 'react'
import { Check } from 'lucide-react'
import type { ActiveWorkout, Exercise, Id, WorkSet } from '../data/model'
import { hasWork, useStore } from '../data/store'
import { activeExercises, exerciseById, gymsByLastVisit, muscleGroupById, variantsAtGym, equipmentOf } from '../data/selectors'
import { ActionRow, GymTag, PrimaryButton, Row, SearchField, Sheet, TextField } from '../ui'
import { ExerciseFields } from './ExerciseForm'
import { DragList } from './DragList'

type SheetProps = { open: boolean; onOpenChange: (open: boolean) => void }

type PickerProps = SheetProps & {
  workout: ActiveWorkout
  /** Swap: exercises of the same muscle group come first. */
  mode: 'swap' | 'add'
  onPick: (exerciseId: Id) => void
}

const hasEquipmentAt = (state: ReturnType<typeof useStore.getState>, exerciseId: Id, gymId: Id) =>
  variantsAtGym(state, gymId).some((v) => equipmentOf(state, v)?.exerciseId === exerciseId)

/** Search all exercises. Same muscle group first when swapping. "New exercise" creates one in place. */
export const ExercisePickerSheet = ({ workout, mode, open, onOpenChange, onPick }: PickerProps) => {
  const state = useStore()
  const [query, setQuery] = useState('')
  const [creating, setCreating] = useState<string | null>(null)
  const current = exerciseById(state, workout.entries[workout.current]?.exerciseId ?? '')
  const q = query.trim().toLowerCase()
  const matches = activeExercises(state).filter((e) => e.name.toLowerCase().includes(q) && e.id !== current?.id)
  const same = mode === 'swap' ? matches.filter((e) => e.muscleGroupId === current?.muscleGroupId) : []
  const rest = matches.filter((e) => !same.includes(e))
  const pick = (id: Id) => {
    setQuery('')
    setCreating(null)
    onPick(id)
  }
  const row = (e: Exercise) => (
    <Row
      key={e.id}
      title={e.name}
      subtitle={muscleGroupById(state, e.muscleGroupId)?.name}
      right={!hasEquipmentAt(state, e.id, workout.gymId) && <span className="text-[13px] text-muted">No equipment here yet</span>}
      onClick={() => pick(e.id)}
    />
  )
  const title = mode === 'swap' ? `Swap ${current?.name ?? 'exercise'}` : 'Add exercise'
  return (
    <Sheet open={open} onOpenChange={(o) => { onOpenChange(o); setCreating(null) }} title={creating !== null ? 'New exercise' : title}>
      {creating !== null ? (
        <ExerciseFields initial={{ name: creating, muscleGroupId: mode === 'swap' ? current?.muscleGroupId ?? '' : '' }} submitLabel={mode === 'swap' ? 'Swap to it' : 'Add to workout'} onSubmit={(f) => pick(state.addExercise(f))} />
      ) : (
        <>
          <SearchField value={query} onChange={setQuery} placeholder="Search exercises" />
          {same.length > 0 && <PickerGroup label={`Same muscle group · ${muscleGroupById(state, current?.muscleGroupId ?? '')?.name}`}>{same.map(row)}</PickerGroup>}
          <PickerGroup label={same.length > 0 ? 'Other exercises' : undefined}>
            {rest.map(row)}
            <Row title={<span className="text-accent">{q ? `New exercise “${query.trim()}”` : 'New exercise'}</span>} onClick={() => setCreating(query.trim())} />
          </PickerGroup>
        </>
      )}
    </Sheet>
  )
}

const PickerGroup = ({ label, children }: { label?: string; children: React.ReactNode }) => (
  <div className="flex flex-col gap-1.5">
    {label && <span className="px-1 text-[13px] font-semibold uppercase tracking-wide text-muted">{label}</span>}
    <div className="divide-y divide-line overflow-hidden rounded-2xl bg-card-2">{children}</div>
  </div>
)

/** Drag to reorder. ⊖ removes an exercise that has no sets yet. Saved on Done. */
export const ReorderSheet = ({ workout, open, onOpenChange }: SheetProps & { workout: ActiveWorkout }) => {
  const state = useStore()
  const [order, setOrder] = useState<number[]>(workout.entries.map((_, i) => i))
  const done = () => {
    state.reorderWorkout(order)
    onOpenChange(false)
  }
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Reorder exercises">
      <DragList
        keys={order}
        onChange={setOrder}
        canRemove={(i) => !hasWork(workout.entries[i])}
        render={(i) => {
          const e = workout.entries[i]
          return (
            <span className="flex flex-col">
              <span className="text-[17px]">{exerciseById(state, e.exerciseId)?.name}</span>
              <span className="text-[13px] text-muted">{e.sets.length ? `${e.sets.length} sets` : e.segments.length ? `${e.segments.length} segments` : 'Nothing logged'}</span>
            </span>
          )
        }}
      />
      <p className="text-[13px] text-muted">Exercises with logged sets or segments cannot be removed.</p>
      <PrimaryButton onClick={done}>Done</PrimaryButton>
    </Sheet>
  )
}

export const ChangeGymSheet = ({ workout, open, onOpenChange }: SheetProps & { workout: ActiveWorkout }) => {
  const state = useStore()
  const pick = (gymId: Id) => {
    state.changeWorkoutGym(gymId)
    onOpenChange(false)
  }
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Change gym">
      <div className="divide-y divide-line overflow-hidden rounded-2xl bg-card-2">
        {gymsByLastVisit(state).map((g) => (
          <Row key={g.id} title={<GymTag name={g.name} />} right={g.id === workout.gymId && <Check className="text-accent" />} onClick={() => pick(g.id)} />
        ))}
      </div>
      <p className="text-[13px] text-muted">Exercises with no sets get the equipment of the new gym. Logged sets stay as they are.</p>
    </Sheet>
  )
}

type EditSetProps = SheetProps & { index: number; setIndex: number; value: WorkSet | undefined }

export const EditSetSheet = ({ index, setIndex, value, open, onOpenChange }: EditSetProps) => (
  <Sheet open={open} onOpenChange={onOpenChange} title={`Set ${setIndex + 1}`}>
    {open && value && <EditSetBody index={index} setIndex={setIndex} value={value} onDone={() => onOpenChange(false)} />}
  </Sheet>
)

const EditSetBody = ({ index, setIndex, value, onDone }: { index: number; setIndex: number; value: WorkSet; onDone: () => void }) => {
  const state = useStore()
  const [weight, setWeight] = useState(String(value.weight))
  const [reps, setReps] = useState(String(value.reps))
  const [rir, setRir] = useState(value.rir === undefined ? '' : String(value.rir))
  const save = () => {
    state.updateSet(index, setIndex, { weight: Number(weight), reps: Number(reps), rir: rir === '' ? undefined : Number(rir) })
    onDone()
  }
  const remove = () => {
    state.deleteSet(index, setIndex)
    onDone()
  }
  return (
    <>
      <div className="grid grid-cols-3 gap-2">
        <TextField inputMode="decimal" placeholder="kg" value={weight} onChange={(e) => setWeight(e.target.value)} />
        <TextField inputMode="numeric" placeholder="reps" value={reps} onChange={(e) => setReps(e.target.value)} />
        <TextField inputMode="numeric" placeholder="RIR" value={rir} onChange={(e) => setRir(e.target.value)} />
      </div>
      <PrimaryButton disabled={!(Number(reps) > 0)} onClick={save}>Save</PrimaryButton>
      <div className="overflow-hidden rounded-2xl bg-card-2"><ActionRow tone="move" label="Delete set" onClick={remove} /></div>
    </>
  )
}

export type KeepPrompt = { routineId: Id; from: Id | null; to: Id }

/** Snackbar after a swap or an added exercise: "Use X in Upper A next time?" */
export const KeepForNextTime = ({ prompt, onClose }: { prompt: KeepPrompt; onClose: () => void }) => {
  const state = useStore()
  const routine = state.routines.find((r) => r.id === prompt.routineId)
  const yes = () => {
    state.updateRoutineAfterChange(prompt.routineId, prompt.from, prompt.to)
    onClose()
  }
  const verb = prompt.from ? 'Use' : 'Add'
  return (
    <div className="fixed inset-x-0 bottom-28 z-30 mx-auto flex w-[calc(100%-16px)] max-w-[464px] items-center gap-3 rounded-2xl bg-card-2 px-4 py-3 shadow-lg" role="status">
      <span className="flex-1 text-[15px]">{verb} {exerciseById(state, prompt.to)?.name} in {routine?.name} next time?</span>
      <button onClick={onClose} className="text-[15px] text-muted">No</button>
      <button onClick={yes} className="text-[15px] font-semibold text-accent">Yes</button>
    </div>
  )
}

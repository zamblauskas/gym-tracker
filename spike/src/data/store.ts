// One in-memory store. Actions return new state (immutable updates).
import { create } from 'zustand'
import type { Segment } from './metrics'
import type { Program, Routine, ActiveWorkout, Settings, Equipment, Exercise, Gym, Id, MuscleGroup, State, Variant, WorkoutEntry, WorkSet } from './model'
import { lastBodyWeight, preferredVariant, routineById } from './selectors'
import { seed } from './seed'

type NewEquipment = Omit<Equipment, 'id' | 'archived' | 'includesBodyWeight'> & { variantName: string; includesBodyWeight?: boolean }

type Actions = {
  addGym: (name: string) => Id
  renameGym: (id: Id, name: string) => void
  archiveGym: (id: Id) => void
  startWorkout: (routineId: Id, gymId: Id) => void
  cancelWorkout: () => void
  updateSettings: (patch: Partial<Settings>) => void
  finishWorkout: () => void
  goToExercise: (index: number) => void
  chooseVariant: (index: number, variantId: Id) => void
  logSet: (index: number, set: WorkSet) => void
  /** Cardio. No rest timer. */
  logSegment: (index: number, segment: Segment) => void
  deleteSegment: (index: number, segmentIndex: number) => void
  deleteSet: (index: number, setIndex: number) => void
  setNotes: (index: number, notes: string) => void
  addRest: (seconds: number) => void
  /** Replace the exercise. If it has sets, the new one is inserted after it instead. */
  swapExercise: (index: number, exerciseId: Id) => void
  addExerciseToWorkout: (exerciseId: Id) => void
  /** order = old indexes in the new order. Missing indexes are removed. */
  reorderWorkout: (order: number[]) => void
  changeWorkoutGym: (gymId: Id) => void
  updateSet: (index: number, setIndex: number, set: WorkSet) => void
  /** "Keep for next time?" = Yes. from = replaced exercise (swap) or null (added). */
  updateRoutineAfterChange: (routineId: Id, from: Id | null, to: Id) => void
  /** New programs start inactive (a draft). */
  addProgram: (name: string) => Id
  /** ids = programs in the new order (Today uses this order). */
  reorderPrograms: (ids: Id[]) => void
  updateProgram: (id: Id, patch: Partial<Pick<Program, 'name' | 'active' | 'routineIds' | 'archived'>>) => void
  /** Creates a routine at the end of the program. */
  addRoutine: (programId: Id, name: string) => Id
  updateRoutine: (id: Id, patch: Partial<Pick<Routine, 'name' | 'exerciseIds' | 'archived'>>) => void
  stopRest: () => void
  setWorkoutBodyWeight: (kg: number) => void
  addMuscleGroup: (name: string) => Id
  renameMuscleGroup: (id: Id, name: string) => void
  /** Set the display order. ids = all group ids in the new order. */
  reorderMuscleGroups: (ids: Id[]) => void
  /** Only for empty groups. A group with exercises is not deleted. */
  deleteMuscleGroup: (id: Id) => void
  addExercise: (fields: Pick<Exercise, 'name' | 'muscleGroupId' | 'cardio'>) => Id
  updateExercise: (id: Id, fields: Partial<Pick<Exercise, 'name' | 'muscleGroupId' | 'cardio'>>) => void
  archiveExercise: (id: Id) => void
  /** Adds equipment with its first variant. Returns the variant id. */
  addEquipment: (fields: NewEquipment) => Id
  updateEquipment: (id: Id, fields: Partial<Pick<Equipment, 'brand' | 'notes' | 'includesBodyWeight'>>) => void
  addVariant: (equipmentId: Id, name: string) => Id
  renameVariant: (id: Id, name: string) => void
  archiveVariant: (id: Id) => void
}

const newId = (): Id => crypto.randomUUID()

const patchById = <T extends { id: Id }>(items: T[], id: Id, patch: Partial<T>): T[] =>
  items.map((item) => (item.id === id ? { ...item, ...patch } : item))

/** Order items by the given ids. Items not in ids keep their place at the end. */
const orderBy = <T extends { id: Id }>(items: T[], ids: Id[]): T[] =>
  [...items].sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id))

/** Default rest. Final app: global setting + override per exercise. */
const REST_SECONDS = 90

const newWorkout = (s: State, routineId: Id, gymId: Id): ActiveWorkout => ({
  routineId,
  gymId,
  startedAt: Date.now(),
  entries: (routineById(s, routineId)?.exerciseIds ?? []).map((exerciseId) => ({ exerciseId, sets: [], segments: [], notes: '' })),
  current: 0,
  rest: null,
  bodyWeight: lastBodyWeight(s),
})

const patchWorkout = (s: State, f: (w: ActiveWorkout) => Partial<ActiveWorkout>): Partial<State> =>
  s.activeWorkout ? { activeWorkout: { ...s.activeWorkout, ...f(s.activeWorkout) } } : {}

const patchEntry = (s: State, index: number, f: (e: WorkoutEntry) => Partial<WorkoutEntry>): Partial<State> =>
  patchWorkout(s, (w) => ({ entries: w.entries.map((e, i) => (i === index ? { ...e, ...f(e) } : e)) }))

/** Entries with sets become history entries on their chosen (or default) variant. */
const toSession = (s: State, w: ActiveWorkout) => ({
  id: newId(),
  routineId: w.routineId,
  gymId: w.gymId,
  date: w.startedAt,
  bodyWeight: w.bodyWeight,
  entries: w.entries
    .filter(hasWork)
    .map((e) => ({
      variantId: e.variantId ?? preferredVariant(s, e.exerciseId, w.gymId)?.id ?? '',
      sets: e.sets,
      segments: e.segments.length ? e.segments : undefined,
      notes: e.notes.trim() || undefined,
    }))
    .filter((e) => e.variantId),
})

/** Logged anything: sets (strength) or segments (cardio). */
export const hasWork = (e: WorkoutEntry | undefined): boolean => !!e && (e.sets.length > 0 || e.segments.length > 0)

const makeVariant = (equipmentId: Id, name: string): Variant => ({ id: newId(), equipmentId, name, archived: false })

export const useStore = create<State & Actions>()((set) => ({
  ...seed(),
  addGym: (name) => {
    const gym: Gym = { id: newId(), name, archived: false }
    set((s) => ({ gyms: [...s.gyms, gym] }))
    return gym.id
  },
  renameGym: (id, name) => set((s) => ({ gyms: patchById(s.gyms, id, { name }) })),
  archiveGym: (id) => set((s) => ({ gyms: patchById(s.gyms, id, { archived: true }) })),
  startWorkout: (routineId, gymId) =>
    set((s) => ({ activeWorkout: newWorkout(s, routineId, gymId) })),
  cancelWorkout: () => set({ activeWorkout: null }),
  updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
  finishWorkout: () =>
    set((s) => (s.activeWorkout ? { sessions: [...s.sessions, toSession(s, s.activeWorkout)], activeWorkout: null } : s)),
  goToExercise: (index) => set((s) => patchWorkout(s, (w) => ({ current: Math.max(0, Math.min(w.entries.length - 1, index)) }))),
  chooseVariant: (index, variantId) => set((s) => patchEntry(s, index, () => ({ variantId }))),
  logSet: (index, workSet) =>
    set((s) => {
      const withSet = patchEntry(s, index, (e) => ({ sets: [...e.sets, workSet] }))
      return patchWorkout({ ...s, ...withSet }, () => ({ rest: { endsAt: Date.now() + REST_SECONDS * 1000, total: REST_SECONDS } }))
    }),
  logSegment: (index, segment) => set((s) => patchEntry(s, index, (e) => ({ segments: [...e.segments, segment] }))),
  deleteSegment: (index, i) => set((s) => patchEntry(s, index, (e) => ({ segments: e.segments.filter((_, k) => k !== i) }))),
  deleteSet: (index, setIndex) => set((s) => patchEntry(s, index, (e) => ({ sets: e.sets.filter((_, i) => i !== setIndex) }))),
  setNotes: (index, notes) => set((s) => patchEntry(s, index, () => ({ notes }))),
  addRest: (seconds) => set((s) => patchWorkout(s, (w) => (w.rest ? { rest: { endsAt: w.rest.endsAt + seconds * 1000, total: w.rest.total + seconds } } : {}))),
  stopRest: () => set((s) => patchWorkout(s, () => ({ rest: null }))),
  setWorkoutBodyWeight: (kg) => set((s) => patchWorkout(s, () => ({ bodyWeight: kg }))),
  swapExercise: (index, exerciseId) =>
    set((s) =>
      patchWorkout(s, (w) => {
        const fresh: WorkoutEntry = { exerciseId, sets: [], segments: [], notes: '' }
        const keepOld = hasWork(w.entries[index])
        const entries = keepOld
          ? [...w.entries.slice(0, index + 1), fresh, ...w.entries.slice(index + 1)]
          : w.entries.map((e, i) => (i === index ? fresh : e))
        return { entries, current: keepOld ? index + 1 : index }
      }),
    ),
  addExerciseToWorkout: (exerciseId) =>
    set((s) => patchWorkout(s, (w) => ({ entries: [...w.entries, { exerciseId, sets: [], segments: [], notes: '' }], current: w.entries.length }))),
  reorderWorkout: (order) =>
    set((s) =>
      patchWorkout(s, (w) => {
        const entries = order.map((i) => w.entries[i])
        const current = Math.max(0, order.indexOf(w.current))
        return { entries, current: Math.min(current, entries.length - 1) }
      }),
    ),
  changeWorkoutGym: (gymId) =>
    set((s) => patchWorkout(s, (w) => ({ gymId, entries: w.entries.map((e) => (e.sets.length ? e : { ...e, variantId: undefined })) }))),
  updateSet: (index, setIndex, workSet) =>
    set((s) => patchEntry(s, index, (e) => ({ sets: e.sets.map((x, i) => (i === setIndex ? workSet : x)) }))),
  updateRoutineAfterChange: (routineId, from, to) =>
    set((s) => ({
      routines: s.routines.map((r) => {
        if (r.id !== routineId) return r
        const at = from === null ? -1 : r.exerciseIds.indexOf(from)
        return { ...r, exerciseIds: at < 0 ? [...r.exerciseIds, to] : r.exerciseIds.map((x, i) => (i === at ? to : x)) }
      }),
    })),
  addMuscleGroup: (name) => {
    const group: MuscleGroup = { id: newId(), name }
    set((s) => ({ muscleGroups: [...s.muscleGroups, group] }))
    return group.id
  },
  renameMuscleGroup: (id, name) => set((s) => ({ muscleGroups: patchById(s.muscleGroups, id, { name }) })),
  reorderMuscleGroups: (ids) => set((s) => ({ muscleGroups: orderBy(s.muscleGroups, ids) })),
  deleteMuscleGroup: (id) =>
    set((s) =>
      s.exercises.some((e) => !e.archived && e.muscleGroupId === id) ? s : { muscleGroups: s.muscleGroups.filter((g) => g.id !== id) },
    ),
  addExercise: (fields) => {
    const exercise: Exercise = { id: newId(), archived: false, ...fields }
    set((s) => ({ exercises: [...s.exercises, exercise] }))
    return exercise.id
  },
  updateExercise: (id, fields) => set((s) => ({ exercises: patchById<Exercise>(s.exercises, id, fields) })),
  archiveExercise: (id) => set((s) => ({ exercises: patchById(s.exercises, id, { archived: true }) })),
  addEquipment: ({ variantName, ...fields }) => {
    const item: Equipment = { id: newId(), archived: false, ...fields, includesBodyWeight: fields.includesBodyWeight ?? false }
    const variant = makeVariant(item.id, variantName)
    set((s) => ({ equipment: [...s.equipment, item], variants: [...s.variants, variant] }))
    return variant.id
  },
  updateEquipment: (id, fields) => set((s) => ({ equipment: patchById<Equipment>(s.equipment, id, fields) })),
  addVariant: (equipmentId, name) => {
    const variant = makeVariant(equipmentId, name)
    set((s) => ({ variants: [...s.variants, variant] }))
    return variant.id
  },
  renameVariant: (id, name) => set((s) => ({ variants: patchById(s.variants, id, { name }) })),
  archiveVariant: (id) => set((s) => ({ variants: patchById(s.variants, id, { archived: true }) })),
  addProgram: (name) => {
    const program: Program = { id: newId(), name, routineIds: [], active: false, archived: false }
    set((s) => ({ programs: [...s.programs, program] }))
    return program.id
  },
  reorderPrograms: (ids) => set((s) => ({ programs: orderBy(s.programs, ids) })),
  updateProgram: (id, patch) => set((s) => ({ programs: patchById<Program>(s.programs, id, patch) })),
  addRoutine: (programId, name) => {
    const routine: Routine = { id: newId(), name, exerciseIds: [], archived: false }
    set((s) => ({
      routines: [...s.routines, routine],
      programs: s.programs.map((p) => (p.id === programId ? { ...p, routineIds: [...p.routineIds, routine.id] } : p)),
    }))
    return routine.id
  },
  updateRoutine: (id, patch) => set((s) => ({ routines: patchById<Routine>(s.routines, id, patch) })),
}))

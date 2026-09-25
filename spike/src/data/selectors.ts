// Pure read functions over State.
import type { Segment } from './metrics'
import type { Equipment, Exercise, Gym, Id, MuscleGroup, Program, Routine, Session, State, Variant, WorkSet } from './model'

export const activeGyms = (s: State): Gym[] => s.gyms.filter((g) => !g.archived)

export const gymById = (s: State, id: Id | null): Gym | undefined => s.gyms.find((g) => g.id === id)

export const activeExercises = (s: State): Exercise[] =>
  s.exercises.filter((e) => !e.archived).sort((a, b) => a.name.localeCompare(b.name))

export const muscleGroupById = (s: State, id: Id): MuscleGroup | undefined => s.muscleGroups.find((g) => g.id === id)

export const exercisesInGroup = (s: State, groupId: Id): Exercise[] =>
  activeExercises(s).filter((e) => e.muscleGroupId === groupId)

export const exerciseById = (s: State, id: Id): Exercise | undefined => s.exercises.find((e) => e.id === id)

export const equipmentById = (s: State, id: Id): Equipment | undefined => s.equipment.find((e) => e.id === id)

export const variantById = (s: State, id: Id): Variant | undefined => s.variants.find((v) => v.id === id)

/** Does the load of this equipment include the user's body weight? */
export const isBodyWeightBased = (item: Equipment | undefined): boolean => !!item && (item.type === 'Bodyweight' || item.includesBodyWeight)

export const equipmentOf = (s: State, v: Variant): Equipment | undefined => equipmentById(s, v.equipmentId)

export const exerciseOf = (s: State, v: Variant): Exercise | undefined => {
  const item = equipmentOf(s, v)
  return item && exerciseById(s, item.exerciseId)
}

const liveVariants = (s: State): Variant[] =>
  s.variants.filter((v) => !v.archived && equipmentOf(s, v)?.archived === false && exerciseOf(s, v)?.archived === false)

export const variantsOfExercise = (s: State, exerciseId: Id): Variant[] =>
  liveVariants(s).filter((v) => equipmentOf(s, v)?.exerciseId === exerciseId)

export const variantsOfEquipment = (s: State, equipmentId: Id): Variant[] =>
  liveVariants(s).filter((v) => v.equipmentId === equipmentId)

/** Variants of this gym's equipment plus shared equipment. */
export const variantsAtGym = (s: State, gymId: Id): Variant[] =>
  liveVariants(s).filter((v) => {
    const g = equipmentOf(s, v)?.gymId
    return g === gymId || g === null
  })

export const ownEquipmentCount = (s: State, gymId: Id): number =>
  s.equipment.filter((e) => !e.archived && e.gymId === gymId).length

/** The equipment name: "Hammer Strength", "Cable · Matrix", "Dumbbells", "Barbell · EZ bar". */
export const equipmentLabel = (item: Equipment): string =>
  item.type === 'Machine' ? item.brand || 'Machine' : [item.type, item.brand].filter(Boolean).join(' · ')

export const machineLabel = (s: State, v: Variant): string => {
  const item = equipmentOf(s, v)
  return item ? equipmentLabel(item) : ''
}

/** Name of a variation. The unnamed one is "Standard". */
export const variationName = (v: Variant): string => v.name || 'Standard'

/** Variation tag for lists. undefined when the equipment has only one variation (no tag needed). */
export const variationTag = (s: State, v: Variant): string | undefined =>
  variantsOfEquipment(s, v.equipmentId).length > 1 ? variationName(v) : undefined

/** Plain text, for sorting and history: "Hammer Strength · Single leg". */
export const variantDetail = (s: State, v: Variant): string =>
  [machineLabel(s, v), variationTag(s, v)].filter(Boolean).join(' · ')

export const whereOf = (s: State, v: Variant): string => {
  const gymId = equipmentOf(s, v)?.gymId ?? null
  return gymId === null ? 'All gyms' : gymById(s, gymId)?.name ?? ''
}

export type Section<T> = { group: string; items: T[] }

/** Like byMuscleGroup, but keeps the group object (for ⊕ actions). */
export const byMuscleGroupId = (s: State, items: Variant[]): { group: MuscleGroup; items: Variant[] }[] =>
  s.muscleGroups
    .map((group) => ({ group, items: byMuscleGroup(s, items).find((x) => x.group === group.name)?.items ?? [] }))
    .filter((x) => x.items.length > 0)

/** Flat list grouped by muscle group. Sorted by exercise name, then detail. */
export const byMuscleGroup = (s: State, items: Variant[]): Section<Variant>[] => {
  const key = (v: Variant) => `${exerciseOf(s, v)?.name ?? ''} ${variantDetail(s, v)}`
  return s.muscleGroups.map((group) => ({
    group: group.name,
    items: items.filter((v) => exerciseOf(s, v)?.muscleGroupId === group.id).sort((a, b) => key(a).localeCompare(key(b))),
  })).filter((section) => section.items.length > 0)
}

export type Performance = { session: Session; sets: WorkSet[]; segments?: Segment[]; notes?: string }

/** All sessions that used this variant, newest first. */
export const performances = (s: State, variantId: Id): Performance[] =>
  s.sessions
    .flatMap((session) =>
      session.entries.filter((e) => e.variantId === variantId).map((e) => ({ session, sets: e.sets, segments: e.segments, notes: e.notes })),
    )
    .sort((a, b) => b.session.date - a.session.date)

export const lastPerformance = (s: State, variantId: Id): Performance | undefined => performances(s, variantId)[0]

export type ExercisePerformance = Performance & { variant: Variant }

/** All sessions of an exercise, on any equipment, in any gym. Newest first. */
export const exerciseHistory = (s: State, exerciseId: Id): ExercisePerformance[] =>
  s.variants
    .filter((v) => equipmentOf(s, v)?.exerciseId === exerciseId)
    .flatMap((variant) => performances(s, variant.id).map((p) => ({ ...p, variant })))
    .sort((a, b) => b.session.date - a.session.date)

/** Date of the newest workout at this gym. undefined if never visited (Math.max of [] is -Infinity). */
export const lastVisit = (s: State, gymId: Id): number | undefined => {
  const dates = s.sessions.filter((x) => x.gymId === gymId).map((x) => x.date)
  return dates.length ? Math.max(...dates) : undefined
}

export type GymSection = { gymId: Id | null; title: string; items: Variant[] }

/** Latest session date for these variants. 0 if never used. */
const lastUse = (s: State, items: Variant[]): number =>
  Math.max(0, ...items.map((v) => lastPerformance(s, v.id)?.session.date ?? 0))

/** Exercise page: one section per gym (most recent use first), then free weights. No "current" gym. */
export const exerciseSections = (s: State, exerciseId: Id): GymSection[] => {
  const all = variantsOfExercise(s, exerciseId)
  const atGym = (gymId: Id | null) => all.filter((v) => equipmentOf(s, v)?.gymId === gymId)
  const gyms = activeGyms(s)
    .map((g) => ({ gymId: g.id, title: g.name, items: atGym(g.id) }))
    .sort((a, b) => lastUse(s, b.items) - lastUse(s, a.items))
  return [...gyms, { gymId: null, title: 'Free weights · all gyms', items: atGym(null) }]
}

/** Gyms sorted by last visit, most recent first. */
export const gymsByLastVisit = (s: State): Gym[] =>
  [...activeGyms(s)].sort((a, b) => (lastVisit(s, b.id) ?? 0) - (lastVisit(s, a.id) ?? 0))

/** Body weight of the most recent workout that logged one. */
export const lastBodyWeight = (s: State): number | undefined =>
  [...s.sessions].sort((a, b) => b.date - a.date).find((x) => x.bodyWeight !== undefined)?.bodyWeight

export const routineById = (s: State, id: Id): Routine | undefined => s.routines.find((r) => r.id === id)

export const activePrograms = (s: State): Program[] => s.programs.filter((p) => p.active && !p.archived)

export const programById = (s: State, id: Id): Program | undefined => s.programs.find((p) => p.id === id)

export const programOfRoutine = (s: State, routineId: Id): Program | undefined =>
  s.programs.find((p) => p.routineIds.includes(routineId))

/** Routines of a program, in order, without archived ones. */
export const routinesOf = (s: State, p: Program): Routine[] =>
  p.routineIds.map((id) => routineById(s, id)).filter((r): r is Routine => !!r && !r.archived)

/** The routine after the last finished routine of this program, wrapping round. First if no history. */
export const nextRoutineIn = (s: State, p: Program): Routine | undefined => {
  const list = routinesOf(s, p)
  const last = [...s.sessions].sort((a, b) => b.date - a.date).find((x) => list.some((r) => r.id === x.routineId))
  const i = last ? list.findIndex((r) => r.id === last.routineId) : -1
  return list[(i + 1) % list.length]
}

/** For a workout: the variant of this exercise at this gym (or shared) used most recently. */
export const preferredVariant = (s: State, exerciseId: Id, gymId: Id): Variant | undefined =>
  variantsAtGym(s, gymId)
    .filter((v) => equipmentOf(s, v)?.exerciseId === exerciseId)
    .sort((a, b) => lastUse(s, [b]) - lastUse(s, [a]))[0]

/** All other variants of the same exercise: other grips, other types, other gyms. */
export const otherVariants = (s: State, v: Variant): Variant[] => {
  const exerciseId = equipmentOf(s, v)?.exerciseId
  return liveVariants(s).filter((o) => o.id !== v.id && equipmentOf(s, o)?.exerciseId === exerciseId)
}

// Domain types for the spike. All data is in memory.
//
// Exercise (movement) 1──* Equipment (type, gym or shared) 1──* Variant = "variation" in the UI (grip, attachment, stance) 1──* history
// History is kept per variant.

import type { CardioConfig, Segment } from './metrics'

export type Id = string

/** User-defined. Order in State.muscleGroups is the display order. */
export type MuscleGroup = { id: Id; name: string }

export const EQUIPMENT_TYPES = ['Machine', 'Cable', 'Dumbbells', 'Barbell', 'Kettlebell', 'Bodyweight'] as const
export type EquipmentType = (typeof EQUIPMENT_TYPES)[number]

/** Shared types are the same in all gyms. They have one history for all gyms. */
export const SHARED_TYPES: readonly EquipmentType[] = ['Dumbbells', 'Barbell', 'Kettlebell', 'Bodyweight']
export const isShared = (type: EquipmentType): boolean => SHARED_TYPES.includes(type)
export const hasBrand = (type: EquipmentType): boolean => type === 'Machine' || type === 'Cable'

export type Gym = { id: Id; name: string; archived: boolean }

/** A movement, for example "Lateral raise". Not tied to a gym or equipment. */
/** cardio: set = cardio exercise (logged as segments). Not set = strength (logged as sets). */
export type Exercise = { id: Id; name: string; muscleGroupId: Id; archived: boolean; cardio?: CardioConfig }

export type Equipment = {
  id: Id
  exerciseId: Id
  type: EquipmentType
  /** null = shared by all gyms. */
  gymId: Id | null
  brand: string
  notes: string
  /** Load = body weight + entered weight (assisted machines: enter a negative weight). Always true for Bodyweight. */
  includesBodyWeight: boolean
  archived: boolean
}

/** A variation: a way to use the equipment (grip, attachment, stance). Empty name = "Standard". */
export type Variant = { id: Id; equipmentId: Id; name: string; archived: boolean }

/** Bodyweight: weight is added weight. Negative = assisted (body weight minus this). */
export type WorkSet = { weight: number; reps: number; rir?: number }

/** notes = workout note for this exercise, e.g. "Try 30 kg, 15 reps". Shown next time. */
/** Strength uses sets, cardio uses segments. */
export type Entry = { variantId: Id; sets: WorkSet[]; segments?: Segment[]; notes?: string }

/** bodyWeight: logged once per workout, used by bodyweight and assisted sets of that workout. */
export type Session = { id: Id; routineId: Id; gymId: Id; date: number; entries: Entry[]; bodyWeight?: number }

/** An ordered list of exercises. The gym picks the equipment at workout time. */
export type Routine = { id: Id; name: string; exerciseIds: Id[]; archived: boolean }

/**
 * An ordered list of routines with its own "next" rotation. Several can be active at once
 * (for example a gym program and a home program). Inactive = a draft you are building.
 */
export type Program = { id: Id; name: string; routineIds: Id[]; active: boolean; archived: boolean }

/** The workout in progress. The only place where a gym is "current". */
export type WorkoutEntry = {
  exerciseId: Id
  /** Chosen equipment. undefined = use the one used last at this gym. */
  variantId?: Id
  sets: WorkSet[]
  segments: Segment[]
  notes: string
}

export type ActiveWorkout = {
  routineId: Id
  gymId: Id
  startedAt: number
  entries: WorkoutEntry[]
  /** Index of the exercise on screen. */
  current: number
  /** Rest timer. null = not running. */
  rest: { endsAt: number; total: number } | null
  /** Pre-filled from the last workout that had one. */
  bodyWeight?: number
}

/** User settings. Progress has no settings: always "Previous" = last time on the same variation. */
export type Settings = { restSeconds: number }

export type State = {
  gyms: Gym[]
  muscleGroups: MuscleGroup[]
  exercises: Exercise[]
  equipment: Equipment[]
  variants: Variant[]
  programs: Program[]
  routines: Routine[]
  sessions: Session[]
  activeWorkout: ActiveWorkout | null
  settings: Settings
}

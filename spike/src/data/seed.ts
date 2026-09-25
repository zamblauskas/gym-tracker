// Invented seed data: 2 gyms, shared free weights, variants, 3 weeks of sessions.
import type { Entry, Equipment, EquipmentType, Exercise, Gym, MuscleGroup, Program, Routine, Session, State, Variant } from './model'

const DAY = 24 * 60 * 60 * 1000

const gyms: Gym[] = [
  { id: 'iron', name: 'Pilaitė', archived: false },
  { id: 'pulse', name: 'Vienuolis', archived: false },
  { id: 'home', name: 'Home', archived: false },
]

const muscleGroups: MuscleGroup[] = ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core', 'Cardio'].map((name) => ({
  id: name.toLowerCase(),
  name,
}))

const exercises: Exercise[] = [
  { id: 'incline', name: 'Incline press', muscleGroupId: 'chest', archived: false },
  { id: 'chest', name: 'Chest press', muscleGroupId: 'chest', archived: false },
  { id: 'pullup', name: 'Pull-up', muscleGroupId: 'back', archived: false },
  { id: 'pulldown', name: 'Lat pulldown', muscleGroupId: 'back', archived: false },
  { id: 'row', name: 'Seated row', muscleGroupId: 'back', archived: false },
  { id: 'shoulder', name: 'Shoulder press', muscleGroupId: 'shoulders', archived: false },
  { id: 'lateral', name: 'Lateral raise', muscleGroupId: 'shoulders', archived: false },
  { id: 'curl', name: 'Biceps curl', muscleGroupId: 'arms', archived: false },
  { id: 'pushdown', name: 'Triceps pushdown', muscleGroupId: 'arms', archived: false },
  { id: 'legpress', name: 'Leg press', muscleGroupId: 'legs', archived: false },
  { id: 'legcurl', name: 'Leg curl', muscleGroupId: 'legs', archived: false },
  { id: 'legext', name: 'Leg extension', muscleGroupId: 'legs', archived: false },
  { id: 'walk', name: 'Incline walk', muscleGroupId: 'cardio', archived: false, cardio: { target: 'time', effort: ['speed', 'incline'] } },
  { id: 'elliptical', name: 'Elliptical', muscleGroupId: 'cardio', archived: false, cardio: { target: 'time', effort: ['level'] } },
]

/** [id, exerciseId, type, gymId, brand, notes] */
type EquipmentSeed = [string, string, EquipmentType, string | null, string, string]

const equipmentSeed: EquipmentSeed[] = [
  ['iron-incline', 'incline', 'Machine', 'iron', 'Hammer Strength', 'Seat 4'],
  ['iron-chest', 'chest', 'Machine', 'iron', 'Technogym', ''],
  ['iron-pulldown', 'pulldown', 'Machine', 'iron', 'Hammer Strength', ''],
  ['iron-row', 'row', 'Machine', 'iron', 'Technogym', 'Chest pad 2'],
  ['iron-shoulder', 'shoulder', 'Machine', 'iron', 'Hammer Strength', ''],
  ['iron-lateral', 'lateral', 'Cable', 'iron', '', 'Low pulley'],
  ['iron-pushdown', 'pushdown', 'Cable', 'iron', '', ''],
  ['iron-legpress', 'legpress', 'Machine', 'iron', 'Cybex', 'Feet high'],
  ['iron-legpress-2', 'legpress', 'Machine', 'iron', 'Hammer Strength', 'Plate loaded, 45°'],
  ['iron-legcurl', 'legcurl', 'Machine', 'iron', 'Technogym', ''],
  ['pulse-incline', 'incline', 'Machine', 'pulse', 'Matrix', 'Seat 6'],
  ['pulse-incline-2', 'incline', 'Machine', 'pulse', 'Smith machine', 'Bench at 30°'],
  ['pulse-chest', 'chest', 'Machine', 'pulse', 'Life Fitness', ''],
  ['pulse-pullup', 'pullup', 'Machine', 'pulse', 'Life Fitness assisted', 'Knee pad'],
  ['pulse-pulldown', 'pulldown', 'Machine', 'pulse', 'Matrix', ''],
  ['pulse-shoulder', 'shoulder', 'Machine', 'pulse', 'Technogym', 'Seat 3'],
  ['pulse-lateral', 'lateral', 'Cable', 'pulse', 'Matrix', ''],
  ['pulse-curl', 'curl', 'Machine', 'pulse', 'Technogym preacher', ''],
  ['pulse-legpress', 'legpress', 'Machine', 'pulse', 'Hammer Strength', ''],
  ['pulse-legext', 'legext', 'Machine', 'pulse', 'Life Fitness', ''],
  ['db-lateral', 'lateral', 'Dumbbells', null, '', ''],
  ['db-curl', 'curl', 'Dumbbells', null, '', 'Alternating'],
  ['bb-curl', 'curl', 'Barbell', null, 'EZ bar', ''],
  ['bw-pullup', 'pullup', 'Bodyweight', null, '', ''],
  ['iron-treadmill', 'walk', 'Machine', 'iron', 'Technogym treadmill', ''],
  ['pulse-treadmill', 'walk', 'Machine', 'pulse', 'Matrix treadmill', 'Max incline 15 %'],
  ['iron-elliptical', 'elliptical', 'Machine', 'iron', 'Life Fitness', ''],
]

const equipment: Equipment[] = equipmentSeed.map(([id, exerciseId, type, gymId, brand, notes]) => ({
  id, exerciseId, type, gymId, brand, notes, archived: false,
  includesBodyWeight: id === 'pulse-pullup',
}))

/** [variantId, equipmentId, name, base weight in kg] */
type VariantSeed = [string, string, string, number]

const variantSeed: VariantSeed[] = [
  ['v-iron-incline', 'iron-incline', '', 20],
  ['v-iron-chest', 'iron-chest', '', 45],
  ['v-iron-pulldown', 'iron-pulldown', '', 60],
  ['v-iron-row', 'iron-row', '', 55],
  ['v-iron-shoulder-n', 'iron-shoulder', 'Narrow grip', 30],
  ['v-iron-shoulder-w', 'iron-shoulder', 'Wide grip', 25],
  ['v-iron-lateral', 'iron-lateral', 'Single handle', 7.5],
  ['v-iron-pushdown-r', 'iron-pushdown', 'Rope', 25],
  ['v-iron-pushdown-b', 'iron-pushdown', 'Straight bar', 30],
  ['v-iron-legpress', 'iron-legpress', '', 140],
  ['v-iron-legpress-2', 'iron-legpress-2', '', 100],
  ['v-iron-legcurl', 'iron-legcurl', '', 40],
  ['v-pulse-incline', 'pulse-incline', '', 35],
  ['v-pulse-incline-2', 'pulse-incline-2', '', 40],
  ['v-pulse-chest', 'pulse-chest', '', 55],
  ['v-pulse-pullup', 'pulse-pullup', '', -34],
  ['v-pulse-pulldown', 'pulse-pulldown', '', 55],
  ['v-pulse-shoulder', 'pulse-shoulder', '', 30],
  ['v-pulse-lateral', 'pulse-lateral', '', 10],
  ['v-pulse-curl', 'pulse-curl', '', 25],
  ['v-pulse-legpress', 'pulse-legpress', '', 120],
  ['v-pulse-legext', 'pulse-legext', '', 45],
  ['v-db-lateral', 'db-lateral', '', 10],
  ['v-db-curl', 'db-curl', '', 14],
  ['v-bb-curl', 'bb-curl', '', 25],
  ['v-bw-pullup', 'bw-pullup', '', 5],
  ['v-iron-treadmill', 'iron-treadmill', '', 0],
  ['v-pulse-treadmill', 'pulse-treadmill', '', 0],
  ['v-iron-elliptical', 'iron-elliptical', '', 0],
]

const variants: Variant[] = variantSeed.map(([id, equipmentId, name]) => ({ id, equipmentId, name, archived: false }))

const baseWeight = new Map(variantSeed.map(([id, , , w]) => [id, w]))

/** Three sets. Weight goes up a little each week. Reps go down set by set. */
const pyramid = (variantId: string, week: number): Entry => {
  const base = (baseWeight.get(variantId) ?? 20) + week * 2.5
  return {
    variantId,
    sets: [
      { weight: base - 5, reps: 12 },
      { weight: base - 2.5, reps: 10 },
      { weight: base, reps: 8 - (week % 2) },
    ],
  }
}

const routine = (id: string, name: string, exerciseIds: string[]): Routine => ({ id, name, exerciseIds, archived: false })

const routines: Routine[] = [
  routine('upper', 'Upper A', ['incline', 'chest', 'shoulder', 'lateral', 'pushdown', 'walk']),
  routine('lower', 'Lower A', ['legpress', 'legcurl', 'legext', 'pulldown', 'row', 'curl', 'pullup', 'elliptical']),
  routine('home-a', 'Home A', ['pullup', 'curl', 'lateral']),
  routine('push', 'Push', ['incline', 'shoulder', 'lateral', 'pushdown']),
  routine('pull', 'Pull', ['pulldown', 'row', 'curl']),
  routine('legs', 'Legs', ['legpress', 'legcurl', 'legext']),
]

/** Gym (active), Home (active), and a draft being built for later. */
const programs: Program[] = [
  { id: 'gym', name: 'Gym · Upper/Lower', routineIds: ['upper', 'lower'], active: true, archived: false },
  { id: 'home', name: 'Home', routineIds: ['home-a'], active: true, archived: false },
  { id: 'ppl', name: 'Push Pull Legs', routineIds: ['push', 'pull', 'legs'], active: false, archived: false },
]

/** [days ago, gymId, week, variant ids] */
type SessionSeed = [number, string, number, string[]]

const upperIron = ['v-iron-incline', 'v-iron-chest', 'v-iron-shoulder-n', 'v-db-lateral', 'v-iron-pushdown-r']
const upperIron2 = ['v-iron-incline', 'v-iron-chest', 'v-iron-shoulder-w', 'v-iron-lateral', 'v-iron-pushdown-b']
const lowerIron = ['v-iron-legpress', 'v-iron-legcurl', 'v-iron-pulldown', 'v-iron-row', 'v-db-curl', 'v-bw-pullup']
const upperPulse = ['v-pulse-incline', 'v-pulse-chest', 'v-pulse-shoulder', 'v-pulse-lateral']
const lowerPulse = ['v-pulse-legpress', 'v-pulse-legext', 'v-pulse-pullup', 'v-pulse-pulldown', 'v-pulse-curl', 'v-bb-curl']

const sessionSeed: SessionSeed[] = [
  [20, 'iron', 0, upperIron],
  [18, 'iron', 0, lowerIron],
  [15, 'pulse', 0, upperPulse],
  [13, 'iron', 1, upperIron2],
  [11, 'pulse', 1, lowerPulse],
  [8, 'pulse', 1, upperPulse],
  [6, 'iron', 2, [...lowerIron, 'v-iron-legpress-2']],
  [3, 'iron', 2, upperIron],
]

/** Workout notes: "session index:variant id" → note. */
const SEED_NOTES: Record<string, string> = {
  '7:v-iron-incline': 'Felt easy. Try 25 kg on all sets.',
  '7:v-iron-chest': 'Left shoulder a bit sore, keep weight.',
  '6:v-iron-legpress': 'Try 150 kg for 10 next time.',
  '5:v-pulse-incline': 'Seat one notch lower.',
}

const sessions: Session[] = sessionSeed.map(([daysAgo, gymId, week, ids], i) => ({
  id: `s${i}`,
  routineId: ids === upperIron || ids === upperIron2 || ids === upperPulse ? 'upper' : 'lower',
  gymId,
  date: Date.now() - daysAgo * DAY,
  entries: ids.map((id) => ({ ...pyramid(id, week), notes: SEED_NOTES[`${i}:${id}`] })),
  bodyWeight: ids.some((id) => id.includes('pullup')) ? 81 - week * 0.5 : undefined,
}))

/** Cardio: segments that get a bit harder each week. Upper days walk, lower days use the elliptical. */
const walk = (variantId: string, week: number): Entry => ({
  variantId,
  sets: [],
  segments: [
    { time: 5, speed: 5, incline: 4 + week, distance: 0.4 },
    { time: 20, speed: 5.5 + week * 0.2, incline: 8 + week, distance: 1.9 + week * 0.1 },
    { time: 5, speed: 5, incline: 2, distance: 0.4 },
  ],
})

const elliptical = (week: number): Entry => ({
  variantId: 'v-iron-elliptical',
  sets: [],
  segments: [{ time: 10, level: 7 + week }, { time: 15, level: 9 + week }],
})

/** session index → cardio entry */
const CARDIO: Record<number, Entry> = {
  0: walk('v-iron-treadmill', 0),
  1: elliptical(0),
  2: walk('v-pulse-treadmill', 0),
  3: walk('v-iron-treadmill', 1),
  5: walk('v-pulse-treadmill', 1),
  6: elliptical(2),
  7: walk('v-iron-treadmill', 2),
}

const withCardio = sessions.map((s, i) => (CARDIO[i] ? { ...s, entries: [...s.entries, CARDIO[i]] } : s))

export const seed = (): State => ({ gyms, muscleGroups, exercises, equipment, variants, programs, routines, sessions: withCardio, activeWorkout: null, settings: { restSeconds: 90 } })

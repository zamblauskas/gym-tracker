import { browser } from '$app/environment';

export type ExerciseTypeCategory = 'strength' | 'cardio';

export interface CardioExercise {
  id: string;
  name: string;
}

export interface CardioExerciseType {
  id: string;
  category: 'cardio';
  name: string;
  targetDurationMin: number;
  exercises: CardioExercise[];
}

export interface CardioWorkoutLog {
  actualDurationMin: number;
  distanceKm: number | null;
  calories: number | null;
}

const CARDIO_TYPES_STORAGE_KEY = 'gym-tracker:cardio-exercise-types:v1';
const CARDIO_LOGS_STORAGE_KEY = 'gym-tracker:cardio-workout-logs:v1';

const defaultCardioExerciseTypes: CardioExerciseType[] = [
  {
    id: 'cardio-incline-treadmill',
    category: 'cardio',
    name: 'Incline Treadmill',
    targetDurationMin: 30,
    exercises: [
      { id: 'cardio-exercise-treadmill-brisk', name: 'Brisk Walk' },
      { id: 'cardio-exercise-treadmill-interval', name: 'Incline Intervals' }
    ]
  }
];

function randomId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export class CardioModel {
  exerciseTypes = $state<CardioExerciseType[]>([]);
  logsByWorkoutExerciseId = $state<Record<string, CardioWorkoutLog>>({});

  constructor() {
    this.load();
  }

  private load() {
    if (!browser) {
      this.exerciseTypes = defaultCardioExerciseTypes;
      this.logsByWorkoutExerciseId = {};
      return;
    }

    try {
      const savedTypes = localStorage.getItem(CARDIO_TYPES_STORAGE_KEY);
      if (savedTypes) {
        const parsedTypes = JSON.parse(savedTypes);
        if (Array.isArray(parsedTypes)) {
          this.exerciseTypes = parsedTypes;
        } else {
          this.exerciseTypes = defaultCardioExerciseTypes;
        }
      } else {
        this.exerciseTypes = defaultCardioExerciseTypes;
      }

      const savedLogs = localStorage.getItem(CARDIO_LOGS_STORAGE_KEY);
      if (savedLogs) {
        const parsedLogs = JSON.parse(savedLogs);
        if (parsedLogs && typeof parsedLogs === 'object') {
          this.logsByWorkoutExerciseId = parsedLogs;
        } else {
          this.logsByWorkoutExerciseId = {};
        }
      } else {
        this.logsByWorkoutExerciseId = {};
      }
    } catch {
      this.exerciseTypes = defaultCardioExerciseTypes;
      this.logsByWorkoutExerciseId = {};
    }
  }

  private persistExerciseTypes() {
    if (!browser) return;
    localStorage.setItem(CARDIO_TYPES_STORAGE_KEY, JSON.stringify($state.snapshot(this.exerciseTypes)));
  }

  private persistLogs() {
    if (!browser) return;
    localStorage.setItem(
      CARDIO_LOGS_STORAGE_KEY,
      JSON.stringify($state.snapshot(this.logsByWorkoutExerciseId))
    );
  }

  listExerciseTypes() {
    return this.exerciseTypes;
  }

  getExerciseTypeById(id: string) {
    return this.exerciseTypes.find((exerciseType) => exerciseType.id === id) ?? null;
  }

  createExerciseType(input: { name: string; targetDurationMin: number }) {
    const nextExerciseType: CardioExerciseType = {
      id: randomId('cardio-type'),
      category: 'cardio',
      name: input.name,
      targetDurationMin: input.targetDurationMin,
      exercises: []
    };
    this.exerciseTypes = [nextExerciseType, ...this.exerciseTypes];
    this.persistExerciseTypes();
    return nextExerciseType.id;
  }

  updateExerciseType(id: string, input: { name: string; targetDurationMin: number }) {
    this.exerciseTypes = this.exerciseTypes.map((exerciseType) =>
      exerciseType.id === id
        ? { ...exerciseType, name: input.name, targetDurationMin: input.targetDurationMin }
        : exerciseType
    );
    this.persistExerciseTypes();
  }

  deleteExerciseType(id: string) {
    this.exerciseTypes = this.exerciseTypes.filter((exerciseType) => exerciseType.id !== id);
    this.persistExerciseTypes();
  }

  createExercise(exerciseTypeId: string, input: { name: string }) {
    this.exerciseTypes = this.exerciseTypes.map((exerciseType) => {
      if (exerciseType.id !== exerciseTypeId) return exerciseType;
      return {
        ...exerciseType,
        exercises: [
          ...exerciseType.exercises,
          {
            id: randomId('cardio-exercise'),
            name: input.name
          }
        ]
      };
    });
    this.persistExerciseTypes();
  }

  getWorkoutLog(workoutExerciseId: string) {
    return this.logsByWorkoutExerciseId[workoutExerciseId] ?? null;
  }

  saveWorkoutLog(workoutExerciseId: string, log: CardioWorkoutLog) {
    this.logsByWorkoutExerciseId = {
      ...this.logsByWorkoutExerciseId,
      [workoutExerciseId]: log
    };
    this.persistLogs();
  }
}

let cardioModel: CardioModel | null = null;

export function getCardioModel() {
  if (!cardioModel) {
    cardioModel = new CardioModel();
  }
  return cardioModel;
}

export function isCardioExerciseTypeId(exerciseTypeId: string) {
  return exerciseTypeId.startsWith('cardio-');
}

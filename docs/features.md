# Gym Tracker: feature inventory

Source: code at `main` plus uncommitted cardio changes. Routes, models, services and DB types were read. The `tests/` folder and migration SQL were not read, so RLS and constraints are not covered.

## 1. Stack and architecture

| Area | Current |
|---|---|
| Framework | SvelteKit 2, Svelte 5 (runes), Tailwind 4, bits-ui, shadcn-style `ui/` components |
| Data | Supabase (Postgres + Auth), direct from browser |
| Server state | TanStack Query v6 (1 h staleTime, optimistic updates, typed query keys) |
| Pattern | Model (rune class) + View service + Command service (CQRS-like), injected via Svelte context |
| Delete style | Soft delete (`deleted_at`) on all entities |
| Analytics | Vercel Analytics |
| Env | `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`, `PUBLIC_TIMER_DURATION` |
| Client-only state | Rest timers (in memory), cardio data (localStorage) |

## 2. Domain model

```
Program 1──* Routine *──* ExerciseType 1──* Exercise *──* Gym
                │            (routine_exercise_types,       (exercise_gyms)
                │             ordered by position)
                │
                1──* Workout 1──* WorkoutExercise 1──* WorkoutSet
                     status:      index, notes,         weight, reps, RIR
                     in_progress  exercise_id (nullable)
                     completed
                     cancelled
```

| Entity | Fields |
|---|---|
| Program | name |
| Routine | name, position (ordered inside program) |
| Exercise type | name, target rep range min/max, target RIR |
| Exercise | name, machine brand, notes, target rep range, target RIR, gyms (many) |
| Gym | name |
| Workout | routine, status, started_at, completed_at |
| Workout exercise | exercise type, chosen exercise (nullable until picked), index, notes |
| Workout set | weight, reps, RIR (optional) |

## 3. Features by area

### 3.1 Auth
- Email + password sign in. No sign up, no reset, no OAuth.
- Session restore on load. Auth state listener.
- User dialog shows email and Logout.
- All routes are hidden behind sign-in (the layout shows the login form instead of the page).

### 3.2 Home (`/`)
- **In-progress workouts**: program, routine, "done/total exercises" badge, time ago. Tap to resume at exercise 0.
- **Next workout**: one card per program with a Start button.
  - Rule: next routine = the one after the last completed routine of that program, wrapping around.
  - If no history, or the last routine was deleted: first routine.
- **Program builder** links: Programs, Exercise Types, Gyms, History.

### 3.3 Programs and routines
| Screen | Actions |
|---|---|
| `/programs` | List (sorted by name, routine count). Create program. |
| `/programs/:id` | List routines. Create routine. Edit program name. Reorder routines (up/down arrows). Delete program (confirm). |
| `/routines/:id` | Show exercise types in order. Edit name. Pick exercise types with checkboxes. Reorder selected types (up/down). Delete routine (confirm). **Start workout.** |

### 3.4 Exercise types and exercises
| Screen | Actions |
|---|---|
| `/exercise-types` | List (sorted by name) with exercise count, rep range and RIR badges. Create strength type. Create cardio type (WIP, see 3.8). |
| `/exercise-types/:id` | Show target rep range and RIR. List exercises. Create exercise. Edit type. Delete type (confirm). |
| `/exercises/:id` | Show brand, notes, targets, gyms. Edit (all fields + gym toggle list). Delete (confirm). |

### 3.5 Gyms
- `/gyms`: list, create.
- `/gyms/:id`: edit name, delete (confirm).
- A gym is a label on an exercise. It is shown as a badge in the exercise selector. It does not filter anything.

### 3.6 Workout session (`/workouts/:id/:index`) — core flow
```
 Start (home or routine)
   │ creates workout (in_progress) + one workout_exercise per routine type, index 0..n
   ▼
 /workouts/:id/0 ──► choose exercise (dialog, by type) ──► log sets ──► next ──► ... ──► Complete
                          ▲                                                     └──► Cancel
                    "Change exercise"
```
- Pager: prev/next arrows, "n / total".
- Exercise type card. Exercise card with its notes.
- Choose or change exercise. A dialog lists exercises of that type with brand and gym badges.
- **Sets**: add (weight, reps, RIR). The add dialog pre-fills from the last set. Edit and delete (confirm) are optimistic. Save is blocked unless weight > 0 and reps > 0.
- **Rest timer**: starts after each added set. Length comes from `PUBLIC_TIMER_DURATION`. Has dismiss. One timer per workout exercise.
- **Volume**: total (weight × reps), "potential" volume (reps + RIR), effort %.
- **Compare with last workout**: volume difference vs the previous completed workout with the same exercise.
- **Set recommendation**: suggests weight × reps for the next set.
  - Shown while current set count < previous set count.
  - weight = min(last set weight, previous matching set weight).
  - reps = ceil(volume gap / weight).
- Notes per workout exercise (textarea, saved on change).
- **Exercise history**: last 5 completed workouts of the same exercise, collapsible. Shows date, program/routine, sets, volume, notes.
- **Complete** (confirm): status completed, sets `completed_at`, go home.
- **Cancel** (confirm): status cancelled, go home. Data is kept, not shown anywhere.

### 3.7 Workout history
- `/workout-history`: last 20 completed workouts, newest first.
- `/workout-history/:id`: duration, completed time ago, program card, routine card. Per exercise: type, exercise, sets with notes. Delete workout (confirm).

### 3.8 Cardio (WIP, uncommitted)
Spec: `docs/cardio-exercise-type-requirements.txt`.

| Item | Status |
|---|---|
| Create, edit, delete cardio type (name, target minutes) | Done. localStorage. |
| Cardio exercises under a type (name only) | Done. localStorage. |
| Seed type "Incline Treadmill" (30 min) with 2 exercises | Done |
| Cardio badge and "N min target" on type card | Done |
| Cardio log in workout (duration required; km, calories optional) with validation messages from spec | Done. localStorage, keyed by workout exercise id. |
| Cardio log shown in history detail (`-` for blanks) | Done |

Observations (not verified at runtime):
- Cardio is detected by the id prefix `cardio-`. Cardio data is not in Supabase.
- Cardio types are not in `exercise_types`. The `routine_exercise_types` FK points to that table. So a cardio type probably cannot be added to a routine, and the cardio log form would never show in a real workout.
- Cardio data does not sync across devices and is lost if browser storage is cleared.
- The spec says mixed workouts (FR5) and DB-backed history. The code does not deliver that yet.

## 4. Behaviors worth keeping in a rebuild

| # | Behavior |
|---|---|
| 1 | Soft delete everywhere. History keeps working after a type, exercise or gym is deleted. |
| 2 | Workout exercise's `exercise_id` is nullable. The user picks the real exercise during the workout. |
| 3 | Next-routine rotation per program. |
| 4 | Optimistic updates for set edit/delete, notes, exercise edit. |
| 5 | Background-refetch indicator (top loading bar). |
| 6 | Add-set pre-fill from the last set. |
| 7 | Volume, potential volume and effort %. |
| 8 | Recommendation rule (3.6). |
| 9 | Confirm dialogs on all destructive actions. |
| 10 | Breadcrumb navigation instead of a nav bar. |

## 5. Not supported today

- Sign up, password reset, multi-user sharing.
- Gym-based filtering or "current gym".
- Edit or delete of an in-progress set from history. Edit of a completed workout.
- Progress charts, PRs, body weight, unit switch (kg only).
- Add or remove exercises in a running workout. Skip or reorder.
- View of cancelled workouts. Search. Pagination (history is capped at 20).
- Offline mode. PWA install.
- Reorder of exercise types outside a routine.

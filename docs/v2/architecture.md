# Gym Tracker v2: architecture

Status: agreed, 2026-11-22. Features and UX: `docs/v2/design.md`. This document: how v2 is built.

## 1. Decisions

| # | Topic | Decision |
|---|---|---|
| A1 | Stack | React, TypeScript, Vite, Tailwind, Jotai, Effect, ts-pattern, Firebase (Auth, Firestore), TanStack Router, vaul + Radix primitives |
| A2 | Overall pattern | **Ports and Adapters** (Hexagonal) with **Functional Core, Imperative Shell** |
| A3 | Changes | **Decider** per aggregate (Elm-style pure core): `decide(command, state) → Either<Error, Event[]>`, `evolve(state, event) → state` |
| A4 | Reads | Jotai derived atoms over the loaded aggregates. No Decider for reads (light **CQRS** split). |
| A5 | Persistence | Firestore, one document per **aggregate** (DDD). Links between aggregates by id only. State is stored, events are not (no event sourcing). |
| A6 | Loading | All user data is loaded into memory from the Firestore offline cache. History and progress are computed in the client. |
| A7 | Active workout | A Firestore document with status `active`. Survives reload and device change. |
| A8 | Effect scope | Application and adapters use Effect (errors, DI, Schema). Domain = plain pure functions with `Either` and `Option`, types from Effect Schema. |
| A9 | Log kinds | **Strategy**: one `LogKind` interface, two implementations (strength, cardio). UI uses `match` (ts-pattern), never `isCardio`. |
| A10 | Schema versions | `schemaVersion` on each document. Migrate on read (Effect Schema transforms). |
| A11 | Seed | The client writes the seed for a new account in one batch on first sign-in |
| A12 | Environment | Local development + Firebase emulators. Hosting: not decided. |
| A13 | Repo | Move v1 to `v1/`. v2 is one Vite app in `v2/`. |
| A14 | Tests | Domain: Vitest + fast-check. Application: in-memory adapters. Adapters: Firestore emulator. A few Playwright flows. |

## 2. Layers

```
┌──────────────────────────────────────────────────────────────────────────────────┐
│ ui/           Screens, kit, routes. Jotai atoms (read models, UI state).           │
│               Sends commands. Never writes to Firestore directly.                  │
├──────────────────────────────────────────────────────────────────────────────────┤
│ application/  Command handlers and the effect runner (Effect).                     │
│               load aggregate → decide → evolve → save → run side effects           │
│               Ports (Effect Context Tags): repositories, Auth, Clock, Ids, Notifier │
├──────────────────────────────────────────────────────────────────────────────────┤
│ domain/       Pure. Schemas, deciders, rules (progress, effort, next routine),     │
│               log kinds. No IO, no React, no Firebase, no Effect runtime.          │
├──────────────────────────────────────────────────────────────────────────────────┤
│ adapters/     Firestore repositories and subscriptions, Firebase Auth, clock,      │
│               notifications, seed. Effect Layers that implement the ports.         │
└──────────────────────────────────────────────────────────────────────────────────┘
```

**Dependency rule:** `ui → application → domain`. `adapters → application (ports) + domain`. Domain imports nothing from the other layers. An ESLint boundaries rule enforces this.

## 3. Folder layout

```
v2/
  src/
    domain/
      shared/          ids.ts, either helpers, errors.ts
      gym/             schema.ts, decider.ts
      muscle-groups/   schema.ts, decider.ts
      exercise/        schema.ts, decider.ts        (exercise + equipment + variations)
      program/         schema.ts, decider.ts        (program + routines), next-routine.ts
      workout/         schema.ts, decider.ts, lifecycle.ts, duration.ts
      log-kind/        log-kind.ts, strength.ts, cardio.ts
      progress/        strength.ts (e1RM, Previous, records), effort.ts (rule chain), metrics.ts
      settings/        schema.ts, decider.ts
      seed/            seed-data.ts
    application/
      ports.ts         Repository<T>, Auth, Clock, IdGen, Notifier (Context Tags)
      commands/        one handler per aggregate: gym.ts, exercise.ts, program.ts, workout.ts, …
      runner.ts        generic: load → decide → evolve → save → effects
      effects.ts       side effects from events (rest timer, notifications)
    adapters/
      firestore/       client.ts, paths.ts, codec.ts, repositories.ts, subscriptions.ts
      auth/            firebase-auth.ts
      system/          clock.ts, ids.ts, notifier.ts
      memory/          in-memory repositories (tests, storybook)
    ui/
      kit/             Screen, Group, Row, Sheet, NavActions, tags, chips, charts (from the spike)
      state/           atoms.ts (collections), selectors.ts (derived), session.ts (auth)
      routes/          TanStack Router route tree
      screens/         today/, workout/, library/, gym/, exercise/, machine/, program/, routine/, history/, session/
      commands.ts      useCommand hook: runs an application command, shows errors
    main.tsx
  tests/
    e2e/               Playwright
  firestore.rules
  firebase.json        emulators
```

## 4. Aggregates and Firestore schema

All paths are under `users/{uid}/`. Every document has `schemaVersion` and `updatedAt`.

| Aggregate | Path | Shape (simplified) |
|---|---|---|
| Gym | `gyms/{gymId}` | `{ name, archived }` |
| MuscleGroups | `meta/muscleGroups` | `{ groups: [{ id, name }] }` (order = display order) |
| Exercise | `exercises/{exerciseId}` | `{ name, muscleGroupId, archived, cardio?: { target, effort[] }, equipment: [{ id, type, gymId \| null, brand, notes, includesBodyWeight, archived, variations: [{ id, name, archived }] }] }` |
| Program | `programs/{programId}` | `{ name, active, archived, position, routines: [{ id, name, archived, exerciseIds[] }] }` |
| Workout | `workouts/{workoutId}` | `{ status: 'active' \| 'finished' \| 'cancelled', programId, routineId, gymId, startedAt, finishedAt?, bodyWeight?, current, rest?: { endsAt, total }, reopenedFrom?: <snapshot>, entries: [{ exerciseId, variationId?, notes, sets: [{ weight, reps, rir?, at }], segments: [{ values, at }] }] }` |
| Settings | `meta/settings` | `{ restSeconds }` |

Rules:

- **Ids** are client-generated (UUID v7: sortable by time). Workout ids sort by start.
- **References** between aggregates are ids only (`variationId`, `gymId`, `exerciseId`). A reader resolves them from the loaded collections.
- **History query** "all performances of variation X" = filter the loaded workouts in memory (A6). If it gets slow, add a read index later; the domain does not change.
- **Security rules:** a user reads and writes only `users/{uid}/**` with `request.auth.uid == uid`. Documents are validated by the app, not by the rules.

## 5. Domain

### 5.1 Decider

```ts
// domain/shared/decider.ts
export interface Decider<S, C, E, Err> {
  readonly initial: S
  readonly decide: (command: C, state: S) => Either.Either<ReadonlyArray<E>, Err>
  readonly evolve: (state: S, event: E) => S
}
```

Commands and events are tagged unions (`Data.TaggedEnum` or `_tag` literals), matched with ts-pattern.

### 5.2 Deciders and their commands

| Aggregate | Commands (examples) | Events (examples) |
|---|---|---|
| Gym | Create, Rename, Archive | GymCreated, GymRenamed, GymArchived |
| MuscleGroups | Add, Rename, Reorder, Delete (only empty) | … |
| Exercise | Create, Update, Archive, AddEquipment, UpdateEquipment, AddVariation, RenameVariation, ArchiveVariation | … |
| Program | Create, Rename, SetActive, Reorder, Archive, AddRoutine, UpdateRoutine (name, exercises), ArchiveRoutine | … |
| Workout | Start, LogSet, UpdateSet, DeleteSet, LogSegment, DeleteSegment, ChooseVariation, Swap, AddExercise, Reorder, ChangeGym, SetBodyWeight, SetNote, GoTo, StartRest, AddRest, StopRest, Finish, Cancel, Reopen, DiscardReopen, Delete | WorkoutStarted, SetLogged, …, RestStarted, WorkoutFinished, WorkoutReopened, … |

Rules in deciders (examples):

| Rule | Where |
|---|---|
| One active workout (L1) | Application checks before `Start` / `Reopen` (needs other aggregates) and passes the fact into the command |
| Remove an exercise only without logged work | Workout `decide` |
| Delete a muscle group only when empty | Application passes "group in use" into the command |
| Swap with logged work inserts after | Workout `decide` |
| Reopen keeps a snapshot; DiscardReopen restores it (L2) | Workout `decide` / `evolve` |

Cross-aggregate facts are loaded by the application and passed **in the command**. A decider never loads data.

### 5.3 Workout lifecycle

```
type WorkoutStatus = 'active' | 'finished' | 'cancelled'
Start  → active
active  ─Finish→ finished      active ─Cancel→ cancelled
finished ─Reopen→ active (reopenedFrom = snapshot)
active (reopened) ─DiscardReopen→ finished (snapshot restored)
```

`lifecycle.ts` holds the allowed transitions. `decide` returns `InvalidTransition` for all others.

### 5.4 Log kind (Strategy)

```ts
// domain/log-kind/log-kind.ts
export interface LogKind<Unit> {
  readonly kind: 'strength' | 'cardio'
  readonly score: (unit: Unit, ctx: ScoreContext) => Option.Option<number>        // e1RM or effort
  readonly beats: (unit: Unit, previous: Unit, ctx: ScoreContext) => boolean        // ✓
  readonly beatHints: (draft: Partial<Unit>, previous: Unit, ctx: ScoreContext) => ReadonlyArray<Hint>
  readonly summary: (units: ReadonlyArray<Unit>, ctx: ScoreContext) => Summary   // primary, line, chips
  readonly records: (today: ReadonlyArray<Unit>, history: ReadonlyArray<Performance<Unit>>, ctx: ScoreContext) => Records
  readonly fields: (exercise: Exercise) => ReadonlyArray<FieldSpec>              // input row
}
```

`strength.ts` and `cardio.ts` implement it. The rules come from the spike (`progress.ts`, `effort.ts`, `metrics.ts`) and `design.md` §7.

## 6. Application

### 6.1 Ports

```ts
class WorkoutRepo extends Context.Tag('WorkoutRepo')<WorkoutRepo, Repository<Workout>>() {}
interface Repository<A> {
  get: (id: Id) => Effect.Effect<Option.Option<A>, RepoError>
  save: (a: A) => Effect.Effect<void, RepoError>
}
// also: GymRepo, ExerciseRepo, ProgramRepo, MetaRepo, Auth, Clock, IdGen, Notifier
```

### 6.2 Command runner

```
handle(command):
  state   ← repo.get(id)                         (from the offline cache)
  facts   ← load cross-aggregate facts if needed
  events  ← decide(command + facts, state)       (pure, Either → typed error)
  next    ← events.reduce(evolve, state)         (pure)
  repo.save(next)                                (offline: queued by Firestore)
  effects(events)                                (rest timer, notifications)
```

- **Offline:** Firestore transactions do not work offline. Commands use plain writes. Conflict policy: **last write wins per aggregate document**. This is acceptable for one user. `updatedAt` is stored for diagnosis.
- **Errors:** typed with `Data.TaggedError` (`InvalidTransition`, `NotFound`, `RepoError`, …). The UI maps them to short messages.

## 7. UI

| Topic | Decision |
|---|---|
| Read state | One atom per collection, fed by Firestore `onSnapshot` through the adapter (decoded with Effect Schema). Derived atoms = the selectors from the spike (`selectors.ts`). |
| UI state | Local atoms or React state (open sheets, edit mode, input fields) |
| Commands | `useCommand()` runs an application command with the Effect runtime. Firestore updates the atoms, so there is no manual cache update. |
| Routing | TanStack Router. One route per screen in `design.md` §4. Sheets are UI state, not routes. Tab bar keeps a stack per tab. |
| Kit | From the spike: `Screen`, `LargeTitle`, `Group`, `Row`, `NavActions`, `Sheet`, `PromptSheet`, `Segmented`, `Chip`, tags, `Chips`, `TrendChart`, `DragList` |
| Matching | ts-pattern `match` for log kind, workout status, command errors |
| PWA | vite-plugin-pwa, Firestore persistent local cache (multi-tab) |

## 8. Code rules

| Rule | Source |
|---|---|
| Functions ≤ 15 lines. A long computation = a sequence of named steps. | CLAUDE.md |
| Prefer pure functions and immutable data. No classes in domain except Effect Tags and errors. | CLAUDE.md |
| Comments in ASD-STE100 Simplified Technical English | CLAUDE.md |
| Name each pattern used in a module comment | CLAUDE.md |
| No `any`. `strict`, `noUncheckedIndexedAccess`. | — |

## 9. Tests

| Layer | Tool | What |
|---|---|---|
| Domain | Vitest + fast-check | Deciders as given/when/then. Property tests: e1RM is monotonic in weight and reps, effort rises with every lever, `evolve` after `decide` never violates invariants. |
| Application | Vitest + memory adapters | Command handlers, cross-aggregate rules (one active workout) |
| Adapters | Vitest + Firestore emulator | Codecs, schema migrations, security rules |
| End to end | Playwright + emulators | Start → log → finish; reopen; add equipment during a workout |

## 10. Build order (vertical slices)

| # | Slice | Proves |
|---|---|---|
| 0 | Move v1 to `v1/`. Scaffold `v2/`, emulators, lint boundaries, kit from the spike. | Tooling |
| 1 | Auth + seed + Library read (exercises, gyms, programs) | Adapter → atoms → UI |
| 2 | Start workout → log strength sets → finish → History | Workout decider end to end |
| 3 | Progress: Previous, ✓, Beat, records, charts | Log kind strength |
| 4 | Cardio | Log kind cardio |
| 5 | Edit flows: exercises, equipment, variations, programs, routines, muscle groups | Other deciders |
| 6 | Reopen, delete, rest timer (after the O1 spike), settings, empty states | Lifecycle |

## 11. Open items

| # | Item |
|---|---|
| O1 | Background rest alert on iOS PWA. Technical spike before slice 6. |
| O2 | Hosting (Firebase Hosting or Vercel). Before the first deploy. |
| O3 | Read index for history if in-memory filtering becomes slow. Not before real data shows it. |

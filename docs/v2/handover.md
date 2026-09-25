# Gym Tracker v2: handover for the implementation agent

You build v2 of a personal gym tracker. This document is standalone. It tells you what to read, what is decided, why, and the traps that are already known. Read all of it before you write code.

## 1. Read in this order

| # | File | What it gives you |
|---|---|---|
| 1 | This file | Context, working rules, decisions with reasons, traps |
| 2 | `docs/v2/design.md` | **What** to build: model, screens, UI rules, workout, progress, lifecycle, first run. Source of truth for features and UX. |
| 3 | `docs/v2/architecture.md` | **How** to build it: layers, aggregates, Firestore schema, Decider, LogKind, ports, tests, build order (slices) |
| 4 | `spike/` | A throwaway React prototype (in-memory, Zustand). It shows the agreed look and the validated rules. Run it: `cd spike && npm install && npm run dev`. |
| 5 | `docs/features.md` | v1 feature inventory. Only for background. v2 changes many of these. |

If `design.md` and the spike differ, `design.md` wins. If you find a conflict between `design.md` and `architecture.md`, stop and ask the user.

## 2. The product in 5 lines

- One user (the owner). Phone. Used in the gym, mid-workout, with one hand.
- The user changes gyms often. Machines differ between gyms. **Core job:** at a gym, see at once for each exercise the machine here and last time's sets ("20 kg: 12, 10, 8"). History is kept per machine and grip ("variation").
- The user sees if strength and cardio effort improve, with simple marks (✓, ★), never with formulas.
- Setup never blocks a workout: gyms and machines are added during the workout.
- Look: Apple Fitness, dark. Behaviour: standard iOS patterns.

## 3. Status

| Item | Status |
|---|---|
| Design (UX, UI, rules) | Done: `docs/v2/design.md` |
| Architecture | Done: `docs/v2/architecture.md` |
| Spike | Done, throwaway. Do not extend it. Do not import from it; copy and clean up what you need. |
| Slice 0 (move v1 to `v1/`, scaffold `v2/`, emulators, lint boundaries, kit) | **The user does it.** Check its state before you start. If something from architecture.md §10 slice 0 is missing, tell the user. |
| Your work | Slices 1 → 6 in `architecture.md` §10 |

## 4. How the user works (follow this)

The user's global instructions (`~/.claude/CLAUDE.md`) apply. The important parts:

| Rule | Detail |
|---|---|
| Version control | Use **jj** (Jujutsu), not git commands. Commit only when the user asks. |
| Writing style | ASD-STE100 Simplified Technical English. Short sentences, plain words, no filler, no praise. Also for code comments. |
| Reporting | Report only failures and decisions the user must make. Do not report "tests pass" or "typecheck clean". |
| Questions | Ask many questions before you implement something that is not decided. Number them 1, 2, 3. Give options a, b, c and your recommendation. |
| Alignment | Do not implement before the why, what and how are agreed. For anything not in the 3 documents, ask. |
| Code | Code quality over speed. Functional style, immutable data, pure functions. **Max 15 lines per function.** Long logic = a sequence of named helper steps. |
| Patterns | Prefer well-known patterns. Name each pattern you use (in the module comment). |
| Visuals | Use tables, ASCII diagrams. Max 160 columns. |
| Tools | Prefer the file edit tools over shell scripts for edits. Scripts are fine for large batch changes. |
| PRs | The user tests every change by hand. Never write "not tested by hand" as a gap. |

## 5. Decisions and the reasons behind them

These were discussed at length. Do not reopen them unless you find a real problem; if you do, ask.

### 5.1 Model

| Decision | Reason | Rejected |
|---|---|---|
| Exercise → Equipment → Variation; history per variation | The same exercise on two machines (or two grips) gives different numbers. Comparing them is wrong. | History per exercise |
| Machine and Cable belong to one gym; Dumbbells, Barbell, Kettlebell, Bodyweight are shared by all gyms | Free weights are the same everywhere. Cable stacks differ (pulley ratios). | A "free weight" flag on the exercise (an exercise can be done with a cable or dumbbells) |
| "Load includes body weight" is an explicit switch on equipment (always on for type Bodyweight) | Assisted machines are type Machine. An implicit rule ("negative weight = assisted") was rejected as hidden. | Implicit negative-weight rule |
| Body weight is logged once per workout, default = last logged | Old workouts keep the body weight of that day, so history stays correct | A global body weight setting |
| Several programs can be active at once (Gym and Home). "Next routine" is per program. | The user has a gym program and a home program, and builds the next program while using the current one | One active program |
| "Home" is a normal gym | No special case | — |
| No targets (rep ranges, RIR targets) on exercises | The user does not plan targets. Progress comes from history. | v1 had targets |
| No "current gym" outside a workout | A gym is a context: the active workout, or the Gym page you opened | A global current gym |

### 5.2 Progress (the most debated area; keep it simple)

| Decision | Reason |
|---|---|
| Strength: **Previous** column = same set number, last workout on the same variation. **✓** when the set's estimated 1RM (Epley: `load × (1 + reps / 30)`) is higher than Previous. | A plain rule the user can check, and e1RM also counts heavier sets with fewer reps (20×12 → 22.5×11) |
| e1RM is **never shown**. No ↓, no "=", no percentages, no settings. | A UX review found that hidden formulas with arrows lose trust. Red arrows mid-workout demotivate. |
| RIR is a **note only**, not in any formula | RIR is logged on some days only. It made the estimate jump. |
| **New best** = today's best single set > best single set ever on this variation. The set is named: "★ New best: 105 × 9". | The user wants to know which set did it |
| **Most work ever** = Σ load × reps today > every earlier workout on this variation | A second record, asked for by the user |
| Beat hint, strength: one option, "Beat: 9 reps at 105 kg" | Two options at a glance were too much |
| Cardio: config = **one target** (time, distance or calories; default time) + **optional effort metrics** (speed, incline, level, cadence) | The user's own split. Time is not always the goal. |
| Cardio: logged as **segments**; Previous = same segment last time; ✓ when segment effort is higher | The user trains fixed intervals ("20 min · 4.9 km/h · 15 %, then 40 min · 4.6 km/h · 12 %") and improves by one lever at a time |
| Cardio effort = a **rule chain** (Chain of Responsibility): speed → METs × minutes (ACSM); level → level × target; cadence → cadence × target; else the target | Generic over the configured metrics. METs is physics; level is machine-specific (history is per machine anyway). |
| Cardio beat hint: one option per lever: "41 min, or 4.7 km/h, or 12.5 %" | That is how the user trains |
| No live "today vs baseline" for cardio | It compared partial totals with full ones and showed false drops |

Test values (from the user's real workouts; use them in unit tests):

| Case | Expected |
|---|---|
| Treadmill 20 min · 4.9 km/h · 15 % | effort 193 (9.6 METs) |
| Treadmill 40 min · 4.6 km/h · 12 % | effort 317; beat hints: 41 min, 4.7 km/h, 12.5 % |
| Elliptical 5 min · level 17 + 5 min · level 13 | total 150; segment 2 hints: 6 min, level 14 |
| Strength 105 × 8 | e1RM 133.0; beat at 105 kg = 9 reps |
| Assisted −34 × 8 at body weight 80 | load 46, e1RM 58.3 |

### 5.3 UI

| Decision | Reason |
|---|---|
| Tabs: Today · Library · History. Mini bar during a workout. | The user tested 3 navigation variants |
| Nav bar right: Edit, then +. "+" pre-fills context. | Standard iOS. Section ⊕ buttons and bottom action rows were tried and rejected as inconsistent. |
| Edit on ordered lists = inline edit mode; on other pages = a sheet | Apple Music playlist / Reminders pattern |
| A workout is started only from Today | Several entry points confused the "one active workout" rule |
| Visual language: gym = cyan pin, all gyms = cyan dumbbell, program = layers, routine = checklist, variation = grey pill, numbers and actions = green, destructive = pink | The user asked for one consistent language. Variation pills were pink first: "overwhelming". |
| No long-press, no swipe actions (except swipe between exercises in the workout) | Unreliable in a phone browser |

## 6. Known traps (found in the spike)

| Trap | What happened | Rule for v2 |
|---|---|---|
| Selector returns a new array or object on each read | Zustand: infinite render loop ("getSnapshot should be cached"). The same class of bug exists with Jotai derived atoms that create new references and with `useSyncExternalStore`. | Derived atoms must be memoised by input. Never build arrays inside a store selector without memoisation. |
| `Math.max(...[])` is `-Infinity`, and `-Infinity \|\| undefined` keeps `-Infinity` | A gym with no workouts crashed `Intl.RelativeTimeFormat` | Use `Option` for "maybe no value". Never use `\|\|` for numeric defaults. |
| Float error in "reps to beat" | 105 × 8 suggested "8 reps" (equal, not better) | Add an epsilon (`1e-9`) where a strict "greater than" decides. Property-test it. |
| Drag inside a vaul sheet | The drag closed the sheet | Put `data-vaul-no-drag` on drag areas. Use pointer capture. |
| A sheet inside a sheet (vaul) | Unreliable open/close | Use vaul nested drawers or avoid nesting |
| v1 service worker on `localhost:5173` | Workbox from v1 served stale responses to the spike | Unregister it in DevTools, or use another port |
| Body weight ranges | `BW +5–+10 kg` was hard to read | Format: `BW +5–10 kg`, `BW −39–34 kg`, `BW` when 0 |
| Partial totals compared with full totals | "Time ↓ −83 %" after the first cardio segment | Compare segment to segment, or only at Finish |

## 7. Spike map: what to reuse

| Spike file | Reuse in v2 as | Notes |
|---|---|---|
| `spike/src/data/progress.ts` | `domain/progress/strength.ts` | e1RM, Previous, records, reps to beat. Validated. |
| `spike/src/data/effort.ts` | `domain/progress/effort.ts` | Rule chain, METs, beat hints. Validated with the test values above. |
| `spike/src/data/metrics.ts` | `domain/progress/metrics.ts` | Target/effort ids, units, steps, summaries (averages weighted by the target) |
| `spike/src/data/display.ts` | Part of `domain/log-kind/*` (`summary`) | Turn into the `LogKind` Strategy. Remove `isCardio` branching. |
| `spike/src/data/format.ts` | `ui/` formatting helpers | Weight and reps ranges, body weight format, relative dates |
| `spike/src/data/selectors.ts` | `ui/state/selectors.ts` (derived atoms) | Memoise (see traps) |
| `spike/src/data/seed.ts` | `domain/seed/` | Shape only. The real seed: about 30 exercises, cardio exercises, routines, one active starter program, 7 muscle groups. No gyms, no equipment. Content is for you to propose. |
| `spike/src/ui.tsx`, `components/DragList.tsx`, `components/Progress.tsx` (TrendChart) | `ui/kit/` | The agreed look. Split into one file per component. |
| `spike/src/screens/*`, `components/*` | Reference for layout and flows | Rewrite. They mix state, rules and view. |
| `spike/src/data/store.ts` | Reference for commands only | Becomes deciders + application handlers |
| `spike/src/nav.tsx`, `App.tsx` | Replace with TanStack Router | — |

Not in the spike (build from `design.md` only): reopen and its snapshot, delete workout, timestamps on sets (duration), swipe between exercises, auth, empty states, per-exercise rest time, real settings.

## 8. Open items you will meet

| # | Item | What to do |
|---|---|---|
| O1 | Rest alert when the app is in the background on iOS (PWA). JavaScript timers stop in the background. | Before slice 6: propose a technical spike (Web Push from a server at the end time, or alert only while open). Ask the user. |
| O2 | Hosting | Not decided. Use emulators. |
| O3 | Starter program and exercise list content | Propose a list to the user in slice 1 |
| O4 | Anything not covered by the 3 documents | Ask. Do not invent features. |

## 9. How to work each slice

```
1. Read the slice in architecture.md §10 and the matching sections of design.md.
2. List questions (numbered, options, recommendation). Wait for answers if any are blocking.
3. Domain first: schemas, decider, rules, with tests (given/when/then + property tests).
4. Application: command handlers with in-memory adapters, tests.
5. Adapters: Firestore codecs and repositories, emulator tests.
6. UI: atoms, screens from the kit, matching the spike's look.
7. Run lint, typecheck, tests. Report only failures and decisions to make.
8. Describe the change (jj) only when the user asks.
```

Definition of done for a slice: the flows of that slice work against the emulators on a phone-size screen; domain rules have tests; no layer boundary violations; functions ≤ 15 lines.

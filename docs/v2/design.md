# Gym Tracker v2: design

Status: agreed design, 2026-11-22. Source of truth for v2 features, UX and UI.
Reference implementation (throwaway): `spike/` (React, in-memory). When this document and the spike differ, this document wins.
Replaces `docs/v2/ux-flows.md` and `docs/v2/wireframes.html`.

## 1. Purpose

| # | Goal |
|---|---|
| 1 | **Core job.** I change gyms often. Machines differ between gyms. When I come to a gym I see at once, for each exercise: the machine here, the weight, and last time's reps, set by set. |
| 2 | **Progress.** I see if my sets and my cardio effort improve. |
| 3 | **No blocking setup.** I add gyms and machines during the workout, when I meet them. |
| 4 | **Simple and consistent.** Apple Fitness look. Standard iOS patterns. Fewer rules over clever rules. |

## 2. Glossary

| Term (UI) | Meaning |
|---|---|
| Gym | A place. "Home" is a gym too. |
| Muscle group | A user-defined group for exercises (Chest, Back, …, Cardio). |
| Exercise | A movement: "Incline press", "Incline walk". Not tied to a gym. Strength or cardio. |
| Equipment | A real thing: a machine in one gym, or free weights shared by all gyms. |
| Variation | A way to use equipment: grip, attachment, stance. The unnamed one is "Standard". |
| Program | An ordered list of routines with its own "next" rotation. |
| Routine | An ordered list of exercises. |
| Workout | One session at one gym, started from a routine. |
| Set | Strength: weight × reps (+ RIR as a note). |
| Segment | Cardio: one part of a session (target value + effort values). |
| Previous | The same set (or segment) number in the last workout on the same variation. |

## 3. Domain model

```
MuscleGroup 1──* Exercise 1──* Equipment 1──* Variation 1──* history entries
                  │ cardio?     type, gym|null    name ("" = Standard)
                  │             brand, notes
                  │             includesBodyWeight
Program 1──* Routine *──* Exercise (ordered)

Workout (session): routine, gym, date, bodyWeight?, entries[]
  entry: variation, sets[] | segments[], note
```

### 3.1 Rules

| # | Rule |
|---|---|
| M1 | History is kept per **variation**. Different machines or grips are never compared. |
| M2 | Equipment type sets the scope. **Machine, Cable**: one gym. **Dumbbells, Barbell, Kettlebell, Bodyweight**: all gyms, one shared history. |
| M3 | A gym can have several machines for one exercise (2 leg presses). |
| M4 | An exercise can exist with no equipment. |
| M5 | **Load includes body weight** for type Bodyweight, and for equipment with the switch "Load includes body weight" on (assisted machines). Load = body weight + entered weight. Assisted = negative weight. |
| M6 | Body weight is logged **once per workout**. The default is the last workout that has one. |
| M7 | A routine belongs to one program. Several programs can be **active** at the same time (Gym and Home). New programs start **not active** (a draft). |
| M8 | "Next routine" is per program: the routine after the last finished routine of that program, wrapping round. |
| M9 | Delete = **archive**. Archived items are hidden. History stays. |
| M10 | Cardio exercise config: **one target** (time, distance or calories; default time) + **optional effort metrics** (speed, incline, level, cadence). |
| M11 | Each set and segment stores a timestamp (for duration, see 8). |

## 4. Navigation and screens

Tab bar: **Today · Library · History**. While a workout is active, a **mini bar** above the tab bar on every other screen returns to it.

| Screen | Content | Nav bar right |
|---|---|---|
| **Today** (no workout) | One card per active program: section header = program, "Next" routine with Start, other routines in the same card with "Start" | 👤 Settings |
| **Today** (workout active) | The workout screen (6.2) | ⋯ · Finish |
| **Library · Exercises** | Exercises grouped by muscle group, search. Row shows where it can be done: 📍 gyms, 🏋 free weights. | Edit (muscle groups: drag, rename, delete empty, add) · + |
| **Library · Programs** | Programs in user order, "Active" / "Not active", "next: …" | Edit (drag to order) · + |
| **Library · Gyms** | Gyms, machine count, last visit | + |
| **Gym** | Equipment of this gym + free weights, grouped by muscle group, with last time | Edit (sheet) · + (add equipment here) |
| **Exercise** | One section per gym (most recent use first), then free weights. Rows = variations with last time. History (all equipment). | Edit (sheet) · + (add equipment) |
| **Machine** (variation) | Title = equipment. Setup note. Variation switch (2+). Last time card. Progress chart. Earlier sessions. | Edit (sheet) · + (new variation) |
| **Program** | Active switch. Numbered routines, "Next" label. | Edit (inline) · + (new routine) |
| **Routine** | Numbered exercises | Edit (inline) · + (add exercises, multi-select) |
| **History** | Workouts: routine, gym, date, count | — |
| **Session** | Routine, gym, date, body weight. Entries with chips and notes. Reopen. | Edit (sheet: delete) |

A workout is started **only from Today**.

## 5. UI rules

### 5.1 Actions

| Rule | Detail |
|---|---|
| U1 | Nav bar right holds at most **Edit** then **+**. Nothing else (exceptions: 👤 on Today, ⋯ / Finish in a workout). |
| U2 | **+** adds to what the page shows. The add sheet pre-fills the context (gym, exercise). |
| U3 | **Edit** on a page whose content is a list you order (Program, Routine, muscle groups, program order) = **inline edit mode**: name field, ≡ drag, ⊖ remove, archive at the bottom, "Done". |
| U4 | **Edit** on any other page = a **sheet** with the item's own fields. Archive is its last row. |
| U5 | Destructive actions are **pink** and only the **last row** of an Edit sheet or edit mode. |
| U6 | One-field input (new gym, new group, new variation) = a small prompt sheet. |
| U7 | A choice of one from a list = native select or a list sheet, not chips (chips only for short fixed sets). |
| U8 | No long-press menus, no swipe actions (unreliable in a phone browser). |

### 5.2 Visual language

| Thing | Look |
|---|---|
| Gym | 📍 map pin, cyan |
| All gyms (free weights) | 🏋 dumbbell, cyan |
| Program | Layers icon, grey |
| Routine | Checklist icon, grey |
| Variation | Grey outlined pill |
| Muscle group | Section header |
| Weights, reps, "last time" | Green numbers |
| Progress mark | Green ✓ (beat Previous), green ★ (best) |
| Actions | Green |
| Destructive | Pink |
| Workout note | 🗒 italic, light background |

### 5.3 Words

The UI never shows: e1RM, baseline, METs, effort score, segment, target. It uses: **Previous**, **Beat**, **New best**, **Most work ever**, **More effort than last time**, **Best ever**, **Standard**, **Variation**.

## 6. Workout

### 6.1 Start

```
Today → Start (routine) → "Where are you?" (gyms by last visit, none preselected, + New gym) → workout
```

Only one workout is active. Equipment per exercise = the variation used last at this gym (or shared).

### 6.2 Workout screen

```
☑ Upper A                                   ⋯  Finish
📍 Pilaitė · 12 min
[Incline press ✓] [Chest press] [Shoulder press] …        ← exercise chips, tap to jump
Incline press                                     ⇄ Swap
Equipment   Hammer Strength [Narrow grip]              ▾
            Seat 4                                         ← setup note
Body weight · this workout   80 kg  ✎                      ← only when load includes body weight
LAST TIME · 6 DAYS AGO                        History ›   ← history sheet: this variation only
[100 × 12] [102.5 × 10] [105 × 8]
🗒 Felt easy. Try 25 kg on all sets.
SET  PREVIOUS     TODAY
1    100 × 12     100 × 12
2    102.5 × 10   105 × 9 ★   ✓
★ New best: 105 × 9 · Most work ever
[ kg ] [ reps ] [ RIR (note) ]                       [Log]
Previous set 3: 105 × 8 · Beat: 9 reps at 105 kg
[ Note for next time … ]
‹ Previous          2 / 6          Next ›
Rest 1:24 ━━━━━━━░░  +15s  Skip  ⛶                          ← anchored above the tab bar
```

| Element | Behaviour |
|---|---|
| Input row | Pre-filled from the last set today, else Previous |
| Rest timer | Starts after a strength Log. Default 90 s (setting), override per exercise. Fullscreen mode, screen stays on. Not for cardio. |
| Equipment sheet | Variations here + free weights. "New equipment here" → type → brand (+ variation, + "Load includes body weight") |
| Swap | Search sheet, same muscle group first. "No equipment here yet" marked. New exercise in place. If the exercise has logged work, the new one is inserted after it. |
| ⋯ menu | Add exercise · Reorder or remove (only without logged work) · Change gym (exercises without work get the new gym's equipment) · Cancel workout (tap twice) |
| Keep for next time? | After Swap or Add: "Use X in Upper A next time?" No / Yes. Yes changes the routine. |
| Edit set | Tap a set: kg, reps, RIR, Save, Delete |
| Notes | Setup note = equipment (permanent). Workout note = this exercise in this workout; shown in next Last time card and in history. |
| Swipe | Left / right between exercises (in v2, not in the spike) |

### 6.3 Finish

```
Finish workout?
Incline press   4 sets          ★ New best: 105 × 9 · Most work ever
Chest press     3 sets
Incline walk    61 min          More effort than last time
Nothing logged: Pec fly.
You can reopen the workout from History.
[ Finish ]
```

## 7. Progress

### 7.1 Strength

| Item | Rule |
|---|---|
| Score of a set | Estimated 1RM = load × (1 + reps / 30). RIR is not used. Load per M5. Never shown. |
| ✓ on a set | Score > score of Previous (same set number, last workout on this variation) |
| Beat hint | Reps needed at the entered weight to beat Previous. One hint only. |
| New best | Today's best set score > best set score ever on this variation. The set gets ★ and is named. |
| Most work ever | Σ load × reps today > the highest of all earlier workouts on this variation |
| Never | No ↓, no "=", no percentages, no settings |

### 7.2 Cardio

| Item | Rule |
|---|---|
| Logging | Segments. Target value required. Pre-filled from Previous, else the last segment today. No rest timer. |
| Effort of a segment | Chain of rules, first that gives a value wins: (1) speed → METs × minutes (ACSM: walking < 7 km/h, running above; minutes = time or distance ÷ speed), (2) level → level × target, (3) cadence → cadence × target, (4) the target itself. Never shown. |
| ✓ on a segment | Effort > effort of Previous segment |
| Beat hint | For each lever (target and each effort metric): the smallest step that beats Previous. "41 min, or 4.7 km/h, or 12.5 %". |
| Finish | "More effort than last time" when total effort > last workout's total |
| Summary (lists, history) | Target total; effort metrics as averages weighted by the target |

Examples: treadmill 20 min · 4.9 km/h · 15 % + 40 min · 4.6 km/h · 12 % = 193 + 317 = 510. Elliptical 5 min · level 17 + 5 min · level 13 = 150.

### 7.3 History

One chart per variation: "Best set per workout" (strength) or "Effort per workout" (cardio). No axis numbers. Rows: date, gym, summary, chips, note. ★ on the best-ever row. "Show all N" after 10 rows.

## 8. Workout lifecycle

```
            start                 finish
  (none) ─────────► active ─────────────► finished ──┐
                      │  cancel (tap twice)          │ reopen (only if no other active)
                      ▼                              │
                  cancelled ◄──────────────── active ◄┘
```

| Rule | Detail |
|---|---|
| L1 | One active workout at a time |
| L2 | **Reopen** (Session page): the workout becomes active again, the screen shows "Reopened". Cancel of a reopened workout discards only the changes since reopening. |
| L3 | **Edit** (Session page sheet): delete workout. |
| L4 | **Duration** = first logged set or segment → last one. Not the Finish time. |
| L5 | Cancelled workouts are stored. Where to show them: deferred (v2 later). |

## 9. First run and defaults

| Item | Decision |
|---|---|
| Account | Required (Google or email + password) |
| Seed for a new account | Muscle groups (7 incl. Cardio), about 30 strength exercises + cardio exercises, routines and one active starter program. No gyms, no equipment. |
| First workout | Start → "Where are you?" → New gym → each exercise "New equipment here" |
| Empty states | Every screen has one line of text and one action. History starts empty. |
| Starter program content | Decided during implementation |

## 10. Settings

Rest time default, rest alert, units (kg), account, sign out. Progress has no settings.

## 11. Deferred (not v2 first release)

Cancelled workouts view · archived items view and restore · History search and filter · whole-workout note · outdoor cardio · result metrics (row 2 km in 7:45) · heart rate · body weight chart · merge duplicate exercises · move equipment between gyms · cross-exercise progress.

## 12. Open items

| # | Item | Type |
|---|---|---|
| O1 | **Rest alert in the background on iOS.** iOS stops JavaScript timers in a background or locked PWA. Options: Web Push from a server at the end time, or alert only when the app is open. | Technical spike on a real iPhone |
| O2 | Architecture: domain model in Effect, Firestore schema and offline sync, Jotai state, module boundaries (Ports and Adapters), log kind Strategy (strength, cardio). | Next phase |
| O3 | Migration from v1: none (start with no data). | Decided, confirm before launch |

## 13. Spike map

| Topic | Spike file |
|---|---|
| Model, seed | `spike/src/data/model.ts`, `seed.ts` |
| Strength progress | `spike/src/data/progress.ts` |
| Cardio metrics, effort chain | `spike/src/data/metrics.ts`, `effort.ts` |
| Display of sets and segments | `spike/src/data/display.ts` |
| Workout | `spike/src/screens/WorkoutScreen.tsx`, `components/WorkoutSheets.tsx`, `components/CardioLog.tsx` |
| UI kit and visual language | `spike/src/ui.tsx` |

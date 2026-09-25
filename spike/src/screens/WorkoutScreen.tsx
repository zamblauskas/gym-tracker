// Active workout. One exercise per screen, with a strip of all exercises on top.
// Nav bar: ⋯ (workout menu) and Finish.
import { useEffect, useState } from 'react'
import { Pencil, ArrowLeftRight, ChevronDown, ChevronLeft, ChevronRight, Check, Maximize2, MoreHorizontal, Trash2 } from 'lucide-react'
import type { EquipmentType, ActiveWorkout, Id, Variant, WorkoutEntry, WorkSet } from '../data/model'
import { useStore } from '../data/store'
import {
  exerciseOf, isBodyWeightBased, equipmentOf, exerciseById, performances, gymById, lastPerformance, machineLabel, preferredVariant, routineById,
  variantById, variantsAtGym, variationTag, whereOf,
} from '../data/selectors'
import { formatSet, relativeDay } from '../data/format'
import { beats, e1rm, previousSet, records, repsToBeat } from '../data/progress'
import { ActionRow, AllGymsTag, Dotted, EquipmentLine, GymTag, Group, LargeTitle, PrimaryButton, Row, RoutineTag, Screen, Sheet, WorkoutNote } from '../ui'
import { Chips } from '../components/SessionRow'
import { CardioLog } from '../components/CardioLog'
import { hasWork } from '../data/store'
import { describe, isCardio } from '../data/display'
import { useNav } from '../nav'
import { ProgressChart, SessionRow, bestStar, scoresOf, useShowAll } from '../components/SessionRow'
import { AddEquipmentSheet } from '../components/AddEquipmentSheet'
import { ChangeGymSheet, EditSetSheet, ExercisePickerSheet, KeepForNextTime, ReorderSheet, type KeepPrompt } from '../components/WorkoutSheets'

type SheetKind = 'history' | 'menu' | 'finish' | 'equipment' | 'newEquipment' | 'swap' | 'add' | 'reorder' | 'gym' | 'editSet' | null

export const WorkoutScreen = ({ workout }: { workout: ActiveWorkout }) => {
  const state = useStore()
  const [sheet, setSheet] = useState<SheetKind>(null)
  const [fullTimer, setFullTimer] = useState(false)
  const [editingSet, setEditingSet] = useState(0)
  const [keep, setKeep] = useState<KeepPrompt | null>(null)
  const entry = workout.entries[workout.current]
  const close = (open: boolean) => !open && setSheet(null)
  const swapTo = (to: Id) => {
    if (entry) state.swapExercise(workout.current, to)
    setSheet(null)
    setKeep({ routineId: workout.routineId, from: entry?.exerciseId ?? null, to })
  }
  const addTo = (to: Id) => {
    state.addExerciseToWorkout(to)
    setSheet(null)
    setKeep({ routineId: workout.routineId, from: null, to })
  }
  const editSet = (i: number) => {
    setEditingSet(i)
    setSheet('editSet')
  }
  const right = (
    <span className="flex items-center gap-5">
      <button onClick={() => setSheet('menu')} aria-label="Workout menu"><MoreHorizontal size={24} /></button>
      <button onClick={() => setSheet('finish')} className="font-semibold">Finish</button>
    </span>
  )
  return (
    <Screen right={right}>
      <LargeTitle title={<RoutineTag name={routineById(state, workout.routineId)?.name ?? 'Workout'} />} subtitle={<Dotted parts={[<GymTag name={gymById(state, workout.gymId)?.name} />, <Elapsed since={workout.startedAt} />]} />} />
      <ExerciseStrip workout={workout} />
      {entry && <ExerciseCard workout={workout} entry={entry} onHistory={() => setSheet('history')} onSwap={() => setSheet('swap')} onEditSet={editSet} onEquipment={() => setSheet('equipment')} />}
      <Pager workout={workout} />
      {workout.current === workout.entries.length - 1 && (
        <Group><ActionRow label="Add exercise" onClick={() => setSheet('add')} /></Group>
      )}
      {entry && <VariationHistorySheet workout={workout} entry={entry} open={sheet === 'history'} onOpenChange={close} />}
      <WorkoutMenu open={sheet === 'menu'} onOpenChange={close} onPick={setSheet} />
      <ExercisePickerSheet workout={workout} mode="swap" open={sheet === 'swap'} onOpenChange={close} onPick={swapTo} />
      <ExercisePickerSheet workout={workout} mode="add" open={sheet === 'add'} onOpenChange={close} onPick={addTo} />
      {sheet === 'reorder' && <ReorderSheet workout={workout} open onOpenChange={close} />}
      <ChangeGymSheet workout={workout} open={sheet === 'gym'} onOpenChange={close} />
      {entry && <EditSetSheet index={workout.current} setIndex={editingSet} value={entry.sets[editingSet]} open={sheet === 'editSet'} onOpenChange={close} />}
      {keep && <KeepForNextTime prompt={keep} onClose={() => setKeep(null)} />}
      <FinishSheet workout={workout} open={sheet === 'finish'} onOpenChange={close} />
      {entry && <EquipmentSheet workout={workout} entry={entry} open={sheet === 'equipment'} onOpenChange={close} onNew={() => setSheet('newEquipment')} />}
      {entry && sheet === 'newEquipment' && (
        <AddEquipmentSheet gymId={workout.gymId} exerciseId={entry.exerciseId} open onOpenChange={close} onAdded={(_, variantId) => state.chooseVariant(workout.current, variantId)} />
      )}
      {workout.rest && <RestBar rest={workout.rest} onFull={() => setFullTimer(true)} />}
      {fullTimer && workout.rest && <FullTimer rest={workout.rest} onClose={() => setFullTimer(false)} />}
    </Screen>
  )
}

const Elapsed = ({ since }: { since: number }) => {
  const now = useNow(30_000)
  return <span>{Math.max(0, Math.round((now - since) / 60000))} min</span>
}

const useNow = (every: number) => {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), every)
    return () => clearInterval(t)
  }, [every])
  return now
}

/** All exercises as chips. Done = check. Tap to jump. */
const ExerciseStrip = ({ workout }: { workout: ActiveWorkout }) => {
  const state = useStore()
  return (
    <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
      {workout.entries.map((e, i) => (
        <button
          key={`${e.exerciseId}-${i}`}
          onClick={() => state.goToExercise(i)}
          className={`flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[13px] font-semibold ${i === workout.current ? 'bg-accent text-black' : 'bg-card text-muted'}`}
        >
          {hasWork(e) && <Check size={14} strokeWidth={3} />}
          {exerciseById(state, e.exerciseId)?.name}
        </button>
      ))}
    </div>
  )
}

type CardProps = { workout: ActiveWorkout; entry: WorkoutEntry; onHistory: () => void; onSwap: () => void; onEditSet: (i: number) => void; onEquipment: () => void }

const ExerciseCard = ({ workout, entry, onHistory, onSwap, onEditSet, onEquipment }: CardProps) => {
  const state = useStore()
  const variant = (entry.variantId && variantById(state, entry.variantId)) || preferredVariant(state, entry.exerciseId, workout.gymId)
  const setup = variant && equipmentOf(state, variant)?.notes
  const exercise = exerciseById(state, entry.exerciseId)
  const cardio = isCardio(exercise)
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-[28px] font-bold leading-tight">{exerciseById(state, entry.exerciseId)?.name}</h2>
        <button onClick={onSwap} className="flex shrink-0 items-center gap-1 rounded-full bg-card px-3 py-1.5 text-[15px] text-accent">
          <ArrowLeftRight size={16} /> Swap
        </button>
      </div>
      <button onClick={onEquipment} className="flex items-center justify-between rounded-2xl bg-card px-4 py-3 text-left active:bg-card-2">
        <span className="flex flex-col">
          <span className="text-[13px] text-muted">Equipment</span>
          <span className="text-[17px]">{variant ? <EquipmentLine name={machineLabel(state, variant)} tag={variationTag(state, variant)} /> : 'Choose or add equipment'}</span>
          {setup && <span className="text-[15px] text-muted">{setup}</span>}
        </span>
        <ChevronDown className="text-muted" />
      </button>
      {!cardio && needsBodyWeight(state, entry, variant) && <BodyWeightRow workout={workout} />}
      {variant && <LastTimeHere variant={variant} onHistory={onHistory} />}
      {cardio && exercise ? (
        <CardioLog index={workout.current} entry={entry} exercise={exercise} history={variant ? performances(state, variant.id) : []} />
      ) : (
        <>
          <LoggedSets index={workout.current} entry={entry} variant={variant} onEdit={onEditSet} />
          <SetEntry key={`${workout.current}-${entry.sets.length}-${variant?.id}`} index={workout.current} entry={entry} variant={variant} />
        </>
      )}
      <textarea
        value={entry.notes}
        onChange={(e) => state.setNotes(workout.current, e.target.value)}
        placeholder={cardio ? "Note for next time (e.g. Try incline 12 %)" : "Note for next time (e.g. Try 30 kg, 15 reps)"}
        rows={2}
        className="w-full rounded-2xl bg-card px-4 py-3 text-[17px] text-label placeholder:text-muted focus:outline-2 focus:outline-accent"
      />
    </div>
  )
}

/** Last time on this equipment: date, set chips, and the note written for this time. */
const LastTimeHere = ({ variant, onHistory }: { variant: Variant; onHistory: () => void }) => {
  const state = useStore()
  const last = lastPerformance(state, variant.id)
  const type = equipmentOf(state, variant)?.type
  if (!type) return null
  return (
    <div className="flex flex-col gap-2.5 rounded-2xl bg-card p-4">
      <div className="flex items-baseline justify-between">
        <span className="text-[13px] font-semibold uppercase tracking-wide text-muted">Last time{last && ` · ${relativeDay(last.session.date)}`}</span>
        <button onClick={onHistory} className="flex items-center text-[15px] text-accent">History <ChevronRight size={16} /></button>
      </div>
      {last ? <Chips items={describe(last, exerciseOf(state, variant), type).chips} /> : <span className="text-[15px] text-muted">No history on this equipment yet.</span>}
      {last?.notes && <WorkoutNote text={last.notes} />}
    </div>
  )
}

/** Context for progress: this variation's history (newest first) and how to read its weights. */
const useProgress = (variant: Variant | undefined) => {
  const state = useStore()
  const type = (variant && equipmentOf(state, variant)?.type) ?? 'Machine'
  const history = variant ? performances(state, variant.id) : []
  const bodyBased = isBodyWeightBased(variant && equipmentOf(state, variant))
  const load = { bodyBased, bodyWeight: state.activeWorkout?.bodyWeight }
  /** Estimate of Previous for set number i (last workout, same set number). */
  const previous = (i: number) => {
    const p = previousSet(history, i)
    return p && { set: p.set, e1rm: e1rm(p.set, p.load(bodyBased)) }
  }
  return { type, bodyBased, load, history, previous }
}

/** Header row for the sets table: SET · PREVIOUS · TODAY. */
const SetsHeader = () => (
  <div className="grid grid-cols-[28px_1fr_1fr_56px] px-4 pb-1 pt-3 text-[12px] font-semibold uppercase tracking-wide text-muted">
    <span>Set</span><span>Previous</span><span>Today</span><span />
  </div>
)

const LoggedSets = ({ index, entry, variant, onEdit }: { index: number; entry: WorkoutEntry; variant: Variant | undefined; onEdit: (i: number) => void }) => {
  const state = useStore()
  const { type, load, history, previous } = useProgress(variant)
  if (entry.sets.length === 0) return null
  const { bestSet, mostWork } = records(entry.sets, load, history)
  const bestIndex = bestSet ? entry.sets.indexOf(bestSet) : -1
  return (
    <div className="overflow-hidden rounded-2xl bg-card">
      <SetsHeader />
      <div className="divide-y divide-line">
        {entry.sets.map((x, i) => {
          const prev = previous(i)
          return (
            <button key={i} onClick={() => onEdit(i)} className="tabular grid w-full grid-cols-[28px_1fr_1fr_56px] items-center px-4 py-3 text-left active:bg-card-2">
              <span className="font-semibold text-muted">{i + 1}</span>
              <span className="text-muted">{prev ? formatSet(prev.set, type) : '—'}</span>
              <span className="text-[17px]">{formatSet(x, type)}{i === bestIndex && <span className="text-accent"> ★</span>}{x.rir !== undefined && <span className="text-[13px] text-muted"> · {x.rir} RIR</span>}</span>
              <span className="flex items-center justify-end gap-2">
                {beats(e1rm(x, load), prev?.e1rm) && <Check size={20} strokeWidth={3} className="text-accent" aria-label="Beat previous" />}
                <span role="button" onClick={(e) => { e.stopPropagation(); state.deleteSet(index, i) }} aria-label="Delete set" className="text-muted"><Trash2 size={17} /></span>
              </span>
            </button>
          )
        })}
      </div>
      <RecordsLine bestSet={bestSet} mostWork={mostWork} type={type} />
    </div>
  )
}

/** Inline entry, pre-filled from the last set or from Previous. Hint: reps needed at this weight to beat Previous. */
/** "★ New best: 105 × 9 · Most work ever". Shown only when there is a record. */
const RecordsLine = ({ bestSet, mostWork, type }: { bestSet?: WorkSet; mostWork: boolean; type: EquipmentType }) => {
  const parts = [bestSet && `★ New best: ${formatSet(bestSet, type)}`, mostWork && 'Most work ever'].filter(Boolean)
  if (parts.length === 0) return null
  return <div className="border-t border-line px-4 py-2.5 text-[15px] font-semibold text-accent">{parts.join(' · ')}</div>
}

const SetEntry = ({ index, entry, variant }: { index: number; entry: WorkoutEntry; variant: Variant | undefined }) => {
  const state = useStore()
  const { type, bodyBased, load, history, previous } = useProgress(variant)
  const n = entry.sets.length
  const prev = previous(n)
  const suggestion: WorkSet | undefined = entry.sets[n - 1] ?? history[0]?.sets[n] ?? history[0]?.sets[0]
  const [weight, setWeight] = useState(String(suggestion?.weight ?? ''))
  const [reps, setReps] = useState(String(suggestion?.reps ?? ''))
  const [rir, setRir] = useState('')
  const missingBodyWeight = bodyBased && load.bodyWeight === undefined
  const valid = Number(reps) > 0 && weight !== '' && !Number.isNaN(Number(weight)) && !missingBodyWeight
  const log = () => state.logSet(index, { weight: Number(weight), reps: Number(reps), rir: rir === '' ? undefined : Number(rir) })
  const beatReps = repsToBeat(prev?.e1rm, Number(weight), load)
  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-[1fr_1fr_0.8fr_auto] items-end gap-2">
        <NumberField label="kg" value={weight} onChange={setWeight} />
        <NumberField label="reps" value={reps} onChange={setReps} />
        <NumberField label="RIR (note)" value={rir} onChange={setRir} />
        <button disabled={!valid} onClick={log} className="h-[50px] rounded-xl bg-accent px-5 text-[17px] font-semibold text-black disabled:opacity-30">Log</button>
      </div>
      <span className="tabular text-[13px] text-muted">
        {prev ? <>Previous set {n + 1}: {formatSet(prev.set, type)}{beatReps && <> · Beat: <span className="text-label">{beatReps} reps at {weight} kg</span></>}</> : `Set ${n + 1}: no previous set`}
      </span>
    </div>
  )
}

const NumberField = ({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) => (
  <label className="flex flex-col gap-1 text-[13px] text-muted">
    {label}
    <input inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value)} className="tabular h-[50px] w-full min-w-0 rounded-xl bg-card px-3 text-center text-[20px] font-semibold text-label focus:outline-2 focus:outline-accent" />
  </label>
)

const useRemaining = (rest: { endsAt: number }) => {
  const now = useNow(250)
  return Math.max(0, Math.ceil((rest.endsAt - now) / 1000))
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

const RestBar = ({ rest, onFull }: { rest: { endsAt: number; total: number }; onFull: () => void }) => {
  const state = useStore()
  const left = useRemaining(rest)
  return (
    <div className="fixed inset-x-0 bottom-[calc(56px+max(8px,env(safe-area-inset-bottom)))] z-20 mx-auto flex w-[calc(100%-16px)] max-w-[464px] items-center gap-3 rounded-2xl bg-card-2 px-4 py-3 shadow-lg">
      <span className="tabular w-14 text-[22px] font-bold text-stand">{clock(left)}</span>
      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line"><span className="block h-full bg-stand" style={{ width: `${(100 * left) / rest.total}%` }} /></span>
      <button onClick={() => state.addRest(15)} className="text-[15px] text-accent">+15s</button>
      <button onClick={state.stopRest} className="text-[15px] text-accent">Skip</button>
      <button onClick={onFull} aria-label="Fullscreen timer" className="text-accent"><Maximize2 size={18} /></button>
    </div>
  )
}

const FullTimer = ({ rest, onClose }: { rest: { endsAt: number; total: number }; onClose: () => void }) => {
  const state = useStore()
  const left = useRemaining(rest)
  return (
    <div className={`fixed inset-0 z-50 flex flex-col items-center justify-center gap-10 ${left === 0 ? 'bg-stand text-black' : 'bg-black'}`}>
      <span className="text-[13px] font-semibold uppercase tracking-widest opacity-70">Rest</span>
      <span className="tabular text-[140px] font-bold leading-none">{clock(left)}</span>
      <div className="flex gap-3">
        {[['+15s', () => state.addRest(15)], ['Skip', () => { state.stopRest(); onClose() }], ['Close', onClose]].map(([label, f]) => (
          <button key={label as string} onClick={f as () => void} className="rounded-full bg-white/15 px-6 py-3 text-[17px] font-semibold">{label as string}</button>
        ))}
      </div>
    </div>
  )
}

const Pager = ({ workout }: { workout: ActiveWorkout }) => {
  const state = useStore()
  const i = workout.current
  return (
    <div className="flex items-center justify-between">
      <button disabled={i === 0} onClick={() => state.goToExercise(i - 1)} className="flex items-center gap-1 text-[17px] text-accent disabled:opacity-30"><ChevronLeft size={22} /> Previous</button>
      <span className="tabular text-[15px] text-muted">{i + 1} / {workout.entries.length}</span>
      <button disabled={i >= workout.entries.length - 1} onClick={() => state.goToExercise(i + 1)} className="flex items-center gap-1 text-[17px] text-accent disabled:opacity-30">Next <ChevronRight size={22} /></button>
    </div>
  )
}

type SheetProps = { open: boolean; onOpenChange: (open: boolean) => void }

const WorkoutMenu = ({ open, onOpenChange, onPick }: SheetProps & { onPick: (s: SheetKind) => void }) => {
  const cancelWorkout = useStore((s) => s.cancelWorkout)
  const [confirm, setConfirm] = useState(false)
  return (
    <Sheet open={open} onOpenChange={(o) => { onOpenChange(o); setConfirm(false) }} title="Workout">
      <div className="divide-y divide-line overflow-hidden rounded-2xl bg-card-2">
        <ActionRow label="Add exercise" onClick={() => onPick('add')} />
        <ActionRow label="Reorder or remove exercises" onClick={() => onPick('reorder')} />
        <ActionRow label="Change gym" onClick={() => onPick('gym')} />
      </div>
      <div className="overflow-hidden rounded-2xl bg-card-2">
        {confirm ? <ActionRow tone="move" label="Tap again to discard this workout" onClick={cancelWorkout} /> : <ActionRow tone="move" label="Cancel workout" onClick={() => setConfirm(true)} />}
      </div>
    </Sheet>
  )
}

/** One line per exercise: what was done, and "New best" (strength) or "More effort than last time" (cardio). */
const FinishSheet = ({ workout, open, onOpenChange }: SheetProps & { workout: ActiveWorkout }) => {
  const state = useStore()
  const done = workout.entries.filter(hasWork)
  const empty = workout.entries.filter((e) => !hasWork(e))
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Finish workout?">
      {done.length > 0 && (
        <div className="divide-y divide-line overflow-hidden rounded-2xl bg-card-2">
          {done.map((e, i) => <FinishLine key={`${e.exerciseId}-${i}`} workout={workout} entry={e} />)}
        </div>
      )}
      {empty.length > 0 && <p className="text-[15px] text-muted">Nothing logged: {empty.map((e) => exerciseById(state, e.exerciseId)?.name).join(', ')}.</p>}
      <p className="text-[13px] text-muted">You can reopen the workout from History.</p>
      <PrimaryButton onClick={state.finishWorkout}>Finish</PrimaryButton>
    </Sheet>
  )
}

const FinishLine = ({ workout, entry }: { workout: ActiveWorkout; entry: WorkoutEntry }) => {
  const state = useStore()
  const exercise = exerciseById(state, entry.exerciseId)
  const variant = (entry.variantId && variantById(state, entry.variantId)) || preferredVariant(state, entry.exerciseId, workout.gymId)
  const history = variant ? performances(state, variant.id) : []
  const bodyBased = isBodyWeightBased(variant && equipmentOf(state, variant))
  const cardio = isCardio(exercise)
  const [today] = scoresOf([{ session: { id: '', routineId: '', gymId: '', date: 0, entries: [], bodyWeight: workout.bodyWeight }, sets: entry.sets, segments: entry.segments }], exercise, bodyBased)
  const type = (variant && equipmentOf(state, variant)?.type) ?? 'Machine'
  const rec = records(entry.sets, { bodyBased, bodyWeight: workout.bodyWeight }, history)
  const strengthLabel = [rec.bestSet && `★ New best: ${formatSet(rec.bestSet, type)}`, rec.mostWork && 'Most work ever'].filter(Boolean).join(' · ')
  const label = cardio ? (beats(today, scoresOf(history.slice(0, 1), exercise, bodyBased)[0]) ? 'More effort than last time' : '') : strengthLabel
  const what = cardio ? describe({ sets: [], segments: entry.segments }, exercise, 'Machine').primary.value : `${entry.sets.length} sets`
  return (
    <Row
      title={exercise?.name}
      subtitle={what}
      right={label && <span className="text-right text-[15px] font-semibold text-accent">{label}</span>}
    />
  )
}

type EquipmentSheetProps = SheetProps & { workout: ActiveWorkout; entry: WorkoutEntry; onNew: () => void }

/** Equipment for this exercise at this gym, plus free weights. "New equipment here" adds one. */
const EquipmentSheet = ({ workout, entry, open, onOpenChange, onNew }: EquipmentSheetProps) => {
  const state = useStore()
  const options = variantsAtGym(state, workout.gymId).filter((v) => equipmentOf(state, v)?.exerciseId === entry.exerciseId)
  const pick = (id: Id) => {
    state.chooseVariant(workout.current, id)
    onOpenChange(false)
  }
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Equipment">
      <div className="divide-y divide-line overflow-hidden rounded-2xl bg-card-2">
        {options.map((v) => (
          <Row key={v.id} title={<EquipmentLine name={machineLabel(state, v)} tag={variationTag(state, v)} />} subtitle={equipmentOf(state, v)?.gymId ? <GymTag name={whereOf(state, v)} /> : 'All gyms'} onClick={() => pick(v.id)} />
        ))}
        <ActionRow label="New equipment here" onClick={onNew} />
      </div>
    </Sheet>
  )
}

/** History of the selected variation only (this machine, this grip). Opens over the workout. */
const VariationHistorySheet = ({ workout, entry, open, onOpenChange }: SheetProps & { workout: ActiveWorkout; entry: WorkoutEntry }) => {
  const state = useStore()
  const { push } = useNav()
  const variant = (entry.variantId && variantById(state, entry.variantId)) || preferredVariant(state, entry.exerciseId, workout.gymId)
  const type = variant && equipmentOf(state, variant)?.type
  const all = variant ? performances(state, variant.id) : []
  const { visible, more } = useShowAll(all)
  if (!variant || !type) return null
  const openExercise = () => {
    onOpenChange(false)
    push({ name: 'exercise', exerciseId: entry.exerciseId })
  }
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={exerciseById(state, entry.exerciseId)?.name ?? 'History'}>
      <span className="-mt-2 text-[15px] text-muted"><Dotted parts={[<EquipmentLine name={machineLabel(state, variant)} tag={variationTag(state, variant)} />, equipmentOf(state, variant)?.gymId ? <GymTag name={whereOf(state, variant)} /> : <AllGymsTag />]} /></span>
      {visible.length === 0 && <p className="text-[15px] text-muted">No history on this equipment yet.</p>}
      <ProgressChart scores={scoresOf(all, exerciseOf(state, variant), isBodyWeightBased(equipmentOf(state, variant)))} cardio={isCardio(exerciseOf(state, variant))} />
      {visible.length > 0 && (
        <div className="divide-y divide-line overflow-hidden rounded-2xl bg-card-2">
          {visible.map((p, k) => (
            <SessionRow key={p.session.id} date={p.session.date} gymName={gymById(state, p.session.gymId)?.name} view={describe(p, exerciseOf(state, variant), type)} notes={p.notes} badge={bestStar(scoresOf(all, exerciseOf(state, variant), isBodyWeightBased(equipmentOf(state, variant))), k)} />
          ))}
          {more}
        </div>
      )}
      <button onClick={openExercise} className="text-[15px] text-accent">All equipment and gyms for this exercise ›</button>
    </Sheet>
  )
}

/** The equipment's load includes body weight (Bodyweight type, or the explicit switch). */
const needsBodyWeight = (state: ReturnType<typeof useStore.getState>, _entry: WorkoutEntry, variant: Variant | undefined): boolean =>
  isBodyWeightBased(variant && equipmentOf(state, variant))

/** One body weight per workout, pre-filled from the last workout that had one. Tap to change. */
const BodyWeightRow = ({ workout }: { workout: ActiveWorkout }) => {
  const [editing, setEditing] = useState(false)
  const value = workout.bodyWeight
  return (
    <>
      <button onClick={() => setEditing(true)} className="flex items-center justify-between rounded-2xl bg-card px-4 py-3 text-left active:bg-card-2">
        <span className="flex flex-col">
          <span className="text-[13px] text-muted">Body weight · this workout</span>
          <span className={`tabular text-[17px] ${value === undefined ? 'text-accent' : ''}`}>{value === undefined ? 'Enter body weight' : `${value} kg`}</span>
        </span>
        <Pencil size={18} className="text-muted" />
      </button>
      <BodyWeightSheet open={editing} onOpenChange={setEditing} initial={value} />
    </>
  )
}

const BodyWeightSheet = ({ open, onOpenChange, initial }: SheetProps & { initial: number | undefined }) => (
  <Sheet open={open} onOpenChange={onOpenChange} title="Body weight">
    {open && <BodyWeightBody initial={initial} onDone={() => onOpenChange(false)} />}
  </Sheet>
)

const BodyWeightBody = ({ initial, onDone }: { initial: number | undefined; onDone: () => void }) => {
  const save = useStore((s) => s.setWorkoutBodyWeight)
  const [value, setValue] = useState(initial === undefined ? '' : String(initial))
  const step = (d: number) => setValue(String(Math.max(0, (Number(value) || 0) + d)))
  return (
    <>
      <div className="flex items-center gap-2">
        <button onClick={() => step(-0.5)} className="h-[50px] w-14 rounded-xl bg-card-2 text-[22px] text-accent" aria-label="Less">−</button>
        <input autoFocus inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} className="tabular h-[50px] min-w-0 flex-1 rounded-xl bg-card-2 text-center text-[22px] font-semibold text-label focus:outline-2 focus:outline-accent" />
        <button onClick={() => step(0.5)} className="h-[50px] w-14 rounded-xl bg-card-2 text-[22px] text-accent" aria-label="More">+</button>
      </div>
      <p className="text-[13px] text-muted">For all bodyweight and assisted exercises in this workout. Next workout starts with this value.</p>
      <PrimaryButton disabled={!(Number(value) > 0)} onClick={() => { save(Number(value)); onDone() }}>Save</PrimaryButton>
    </>
  )
}

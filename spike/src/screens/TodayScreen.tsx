// Today. No workout: next routine + Start. Workout active: the workout at its gym.
import { useState } from 'react'
import type { Id, Program, Routine } from '../data/model'
import { useStore } from '../data/store'
import { activePrograms, exerciseById, nextRoutineIn, routinesOf } from '../data/selectors'
import { LargeTitle, PrimaryButton, ProgramTag, RoutineTag, Screen } from '../ui'
import { StartWorkoutSheet } from '../components/StartWorkoutSheet'
import { WorkoutScreen } from './WorkoutScreen'
import { SettingsSheet } from '../components/SettingsSheet'
import { CircleUserRound } from 'lucide-react'

const today = () => new Date().toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' })

export const TodayScreen = () => {
  const active = useStore((s) => s.activeWorkout)
  return active ? <WorkoutScreen workout={active} /> : <IdleView />
}

/** One "Next" card per active program (for example Gym and Home). */
const IdleView = () => {
  const state = useStore()
  const [starting, setStarting] = useState<Id | null>(null)
  const [settings, setSettings] = useState(false)
  const programs = activePrograms(state)
  return (
    <Screen right={<button onClick={() => setSettings(true)} aria-label="Settings"><CircleUserRound size={28} /></button>}>
      <LargeTitle title="Today" subtitle={today()} />
      {programs.length === 0 && <p className="text-[15px] text-muted">No active program. Make one active in Library → Programs.</p>}
      {programs.map((p) => <ProgramBlock key={p.id} program={p} onStart={setStarting} />)}
      <StartWorkoutSheet
        open={starting !== null}
        onOpenChange={(o) => !o && setStarting(null)}
        onPick={(gymId) => starting && state.startWorkout(starting, gymId)}
      />
      <SettingsSheet open={settings} onOpenChange={setSettings} />
    </Screen>
  )
}

/** One card per program: program name as the section header, Next routine on top, the other routines below a line. */
const ProgramBlock = ({ program, onStart }: { program: Program; onStart: (routineId: Id) => void }) => {
  const state = useStore()
  const next = nextRoutineIn(state, program)
  const others = routinesOf(state, program).filter((r) => r.id !== next?.id)
  if (!next) return null
  return (
    <section className="flex flex-col gap-2">
      <h2 className="px-1 text-[22px] font-bold tracking-tight"><ProgramTag name={program.name} /></h2>
      <div className="overflow-hidden rounded-2xl bg-card">
        <NextRoutine routine={next} onStart={() => onStart(next.id)} />
        {others.length > 0 && (
          <div className="divide-y divide-line border-t border-line">
            {others.map((r) => <OtherRoutine key={r.id} routine={r} onStart={() => onStart(r.id)} />)}
          </div>
        )}
      </div>
    </section>
  )
}

const NextRoutine = ({ routine, onStart }: { routine: Routine; onStart: () => void }) => {
  const state = useStore()
  const exercises = routine.exerciseIds.map((id) => exerciseById(state, id)?.name).filter(Boolean)
  return (
    <div className="flex flex-col gap-3 p-5">
      <div className="text-[13px] font-semibold uppercase tracking-wide text-accent">Next</div>
      <div className="text-[28px] font-bold leading-tight"><RoutineTag name={routine.name} /></div>
      <div className="text-[15px] text-muted">{exercises.join(' · ')}</div>
      <PrimaryButton onClick={onStart}>Start</PrimaryButton>
    </div>
  )
}

/** A routine that is not next. Same card, smaller, with a text "Start" action. */
const OtherRoutine = ({ routine, onStart }: { routine: Routine; onStart: () => void }) => (
  <button onClick={onStart} className="flex w-full items-center gap-3 px-5 py-3 text-left active:bg-card-2">
    <span className="flex min-w-0 flex-1 flex-col">
      <span className="text-[17px]"><RoutineTag name={routine.name} /></span>
      <span className="text-[13px] text-muted">{routine.exerciseIds.length} exercises</span>
    </span>
    <span className="text-[15px] font-semibold text-accent">Start</span>
  </button>
)

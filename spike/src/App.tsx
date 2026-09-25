import { useState } from 'react'
import { Clock, Dumbbell, LayoutGrid } from 'lucide-react'
import { NavContext, type Route, type Tab } from './nav'
import { useStore } from './data/store'
import type { State } from './data/model'
import { exerciseById, gymById, machineLabel, programById, routineById, variantById } from './data/selectors'
import { TodayScreen } from './screens/TodayScreen'
import { LibraryScreen } from './screens/LibraryScreen'
import { HistoryScreen, SessionScreen } from './screens/HistoryScreen'
import { GymScreen } from './screens/GymScreen'
import { VariantScreen } from './screens/VariantScreen'
import { ExerciseScreen } from './screens/ExerciseScreen'
import { RoutineScreen } from './screens/RoutineScreen'
import { ProgramScreen } from './screens/ProgramScreen'
import { MiniBar } from './components/MiniBar'
import { Toast } from './toast'

const ROOTS: Record<Tab, Route> = { today: { name: 'today' }, library: { name: 'library' }, history: { name: 'history' } }

const TABS: { tab: Tab; label: string; icon: typeof Clock }[] = [
  { tab: 'today', label: 'Today', icon: Dumbbell },
  { tab: 'library', label: 'Library', icon: LayoutGrid },
  { tab: 'history', label: 'History', icon: Clock },
]

const titleOf = (s: State, route: Route): string => {
  switch (route.name) {
    case 'today': return 'Today'
    case 'library': return 'Library'
    case 'history': return 'History'
    case 'exercise': return exerciseById(s, route.exerciseId)?.name ?? 'Exercise'
    case 'session': return routineById(s, s.sessions.find((x) => x.id === route.sessionId)?.routineId ?? '')?.name ?? 'Workout'
    case 'gym': return gymById(s, route.gymId)?.name ?? 'Gym'
    case 'program': return programById(s, route.programId)?.name ?? 'Program'
    case 'routine': return routineById(s, route.routineId)?.name ?? 'Routine'
    case 'variant': {
      const v = variantById(s, route.variantId)
      return v ? machineLabel(s, v) : 'Equipment'
    }
  }
}

const renderRoute = (route: Route) => {
  switch (route.name) {
    case 'today': return <TodayScreen />
    case 'library': return <LibraryScreen />
    case 'history': return <HistoryScreen />
    case 'exercise': return <ExerciseScreen exerciseId={route.exerciseId} />
    case 'session': return <SessionScreen sessionId={route.sessionId} />
    case 'gym': return <GymScreen gymId={route.gymId} />
    case 'program': return <ProgramScreen programId={route.programId} />
    case 'routine': return <RoutineScreen routineId={route.routineId} />
    case 'variant': return <VariantScreen variantId={route.variantId} />
  }
}

export default function App() {
  const state = useStore()
  const [tab, setTab] = useState<Tab>('today')
  const [stacks, setStacks] = useState<Record<Tab, Route[]>>({ today: [ROOTS.today], library: [ROOTS.library], history: [ROOTS.history] })
  const stack = stacks[tab]
  const update = (next: Route[]) => setStacks((all) => ({ ...all, [tab]: next }))
  const nav = {
    push: (route: Route) => update([...stack, route]),
    pop: () => update(stack.slice(0, -1)),
    backLabel: stack.length > 1 ? titleOf(state, stack[stack.length - 2]) : undefined,
  }
  const selectTab = (next: Tab) => (next === tab ? update([ROOTS[next]]) : setTab(next))
  const onWorkout = tab === 'today' && stack.length === 1
  const openWorkout = () => {
    setStacks((all) => ({ ...all, today: [ROOTS.today] }))
    setTab('today')
  }

  return (
    <div className="mx-auto h-full max-w-[480px] overflow-y-auto">
      <NavContext.Provider value={nav}>
        <div key={`${tab}-${stack.length}`}>{renderRoute(stack[stack.length - 1])}</div>
      </NavContext.Provider>
      {!onWorkout && <MiniBar onOpen={openWorkout} />}
      <Toast />
      <nav className="fixed inset-x-0 bottom-0 z-20 mx-auto flex max-w-[480px] border-t border-line bg-card/85 pb-[max(8px,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-xl">
        {TABS.map(({ tab: t, label, icon: Icon }) => (
          <button key={t} onClick={() => selectTab(t)} className={`flex flex-1 flex-col items-center gap-0.5 text-[10px] font-medium ${t === tab ? 'text-accent' : 'text-muted'}`}>
            <Icon size={24} strokeWidth={t === tab ? 2.4 : 1.8} />
            {label}
          </button>
        ))}
      </nav>
    </div>
  )
}

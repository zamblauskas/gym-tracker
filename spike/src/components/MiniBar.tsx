// Shown on every screen except the workout itself while a workout is active. Tap = back to the workout.
import { Play } from 'lucide-react'
import { useStore } from '../data/store'
import { gymById, routineById } from '../data/selectors'
import { GymTag } from '../ui'

export const MiniBar = ({ onOpen }: { onOpen: () => void }) => {
  const state = useStore()
  const w = state.activeWorkout
  if (!w) return null
  return (
    <button onClick={onOpen} className="fixed inset-x-0 bottom-[calc(56px+max(8px,env(safe-area-inset-bottom)))] z-20 mx-auto flex w-[calc(100%-16px)] max-w-[464px] items-center gap-3 rounded-2xl bg-card-2 px-4 py-3 text-left shadow-lg">
      <span className="grid h-8 w-8 place-items-center rounded-full bg-accent text-black"><Play size={16} fill="currentColor" /></span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[15px] font-semibold">{routineById(state, w.routineId)?.name} · {w.current + 1}/{w.entries.length}</span>
        <span className="text-[13px] text-muted"><GymTag name={gymById(state, w.gymId)?.name} /></span>
      </span>
    </button>
  )
}

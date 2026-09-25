// Library edit mode: drag to reorder groups, tap to rename, delete empty groups, add a group.
import { useRef, useState, type PointerEvent } from 'react'
import { GripVertical, MinusCircle } from 'lucide-react'
import type { Id, MuscleGroup } from '../data/model'
import { useStore } from '../data/store'
import { exercisesInGroup } from '../data/selectors'
import { ActionRow, Group, PromptSheet } from '../ui'



export const GroupEditor = () => {
  const state = useStore()
  const [prompt, setPrompt] = useState<MuscleGroup | 'new' | null>(null)
  const submit = (name: string) => {
    if (prompt === 'new') state.addMuscleGroup(name)
    else if (prompt) state.renameMuscleGroup(prompt.id, name)
    setPrompt(null)
  }
  return (
    <>
      <Group header="Muscle groups" footer="Drag ≡ to reorder. Tap a name to rename. Only empty groups can be deleted.">
        <DragList
          groups={state.muscleGroups}
          count={(id) => exercisesInGroup(state, id).length}
          onReorder={state.reorderMuscleGroups}
          onRename={setPrompt}
          onDelete={state.deleteMuscleGroup}
        />
        <ActionRow label="Add muscle group" onClick={() => setPrompt('new')} />
      </Group>
      <PromptSheet
        open={prompt !== null}
        onOpenChange={(o) => !o && setPrompt(null)}
        title={prompt === 'new' ? 'New muscle group' : 'Rename group'}
        placeholder="e.g. Glutes"
        initial={prompt && prompt !== 'new' ? prompt.name : ''}
        onSubmit={submit}
      />
    </>
  )
}

type DragListProps = {
  groups: MuscleGroup[]
  count: (id: Id) => number
  onReorder: (ids: Id[]) => void
  onRename: (g: MuscleGroup) => void
  onDelete: (id: Id) => void
}

/** Pointer-based drag. The order is local while dragging and is saved on release. */
const DragList = ({ groups, count, onReorder, onRename, onDelete }: DragListProps) => {
  const [order, setOrder] = useState<Id[] | null>(null)
  const [dragId, setDragId] = useState<Id | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const ids = order ?? groups.map((g) => g.id)
  const start = (e: PointerEvent, id: Id) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    setDragId(id)
    setOrder(ids)
  }
  const move = (e: PointerEvent) => {
    if (!dragId || !listRef.current) return
    const rows = [...listRef.current.children] as HTMLElement[]
    const target = rows.findIndex((r) => e.clientY < r.getBoundingClientRect().bottom)
    const to = target < 0 ? rows.length - 1 : target
    setOrder(moveTo(ids, dragId, to))
  }
  const end = () => {
    if (order) onReorder(order)
    setDragId(null)
    setOrder(null)
  }
  return (
    <div ref={listRef} className="divide-y divide-line">
      {ids.map((id) => {
        const g = groups.find((x) => x.id === id)
        if (!g) return null
        const n = count(id)
        return (
          <div key={id} className={`flex items-center gap-3 px-4 py-3 ${dragId === id ? 'bg-card-2' : ''}`}>
            <button aria-label="Delete" disabled={n > 0} onClick={() => onDelete(id)} className="disabled:opacity-20">
              <MinusCircle size={22} className="text-move" />
            </button>
            <button onClick={() => onRename(g)} className="flex flex-1 flex-col text-left">
              <span className="text-[17px]">{g.name}</span>
              <span className="text-[13px] text-muted">{n} exercises</span>
            </button>
            <span onPointerDown={(e) => start(e, id)} onPointerMove={move} onPointerUp={end} className="cursor-grab touch-none p-1 text-muted" aria-label="Drag to reorder">
              <GripVertical size={22} />
            </span>
          </div>
        )
      })}
    </div>
  )
}

const moveTo = (ids: Id[], id: Id, to: number): Id[] => {
  const rest = ids.filter((x) => x !== id)
  return [...rest.slice(0, to), id, ...rest.slice(to)]
}

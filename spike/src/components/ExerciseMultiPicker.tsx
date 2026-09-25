// Pick several exercises at once (✓), then Add. "New exercise" creates one and selects it.
import { useState } from 'react'
import { Check } from 'lucide-react'
import type { Id } from '../data/model'
import { useStore } from '../data/store'
import { activeExercises, muscleGroupById } from '../data/selectors'
import { PrimaryButton, Row, SearchField, Sheet } from '../ui'
import { ExerciseFields } from './ExerciseForm'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Already in the list: shown with a grey "Added". */
  existing: Id[]
  onAdd: (ids: Id[]) => void
}

export const ExerciseMultiPicker = ({ open, onOpenChange, existing, onAdd }: Props) => (
  <Sheet open={open} onOpenChange={onOpenChange} title="Add exercises">
    {open && <PickerBody existing={existing} onAdd={(ids) => { onAdd(ids); onOpenChange(false) }} />}
  </Sheet>
)

const PickerBody = ({ existing, onAdd }: { existing: Id[]; onAdd: (ids: Id[]) => void }) => {
  const state = useStore()
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<Id[]>([])
  const [creating, setCreating] = useState<string | null>(null)
  const q = query.trim().toLowerCase()
  const matches = activeExercises(state).filter((e) => e.name.toLowerCase().includes(q))
  const toggle = (id: Id) => setSelected((xs) => (xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id]))
  if (creating !== null) {
    return <ExerciseFields initial={{ name: creating, muscleGroupId: '' }} submitLabel="Create and select" onSubmit={(f) => { toggle(state.addExercise(f)); setCreating(null) }} />
  }
  return (
    <>
      <SearchField value={query} onChange={setQuery} placeholder="Search exercises" />
      <div className="divide-y divide-line overflow-hidden rounded-2xl bg-card-2">
        {matches.map((e) => {
          const isIn = existing.includes(e.id)
          const on = selected.includes(e.id)
          return (
            <Row
              key={e.id}
              title={e.name}
              subtitle={muscleGroupById(state, e.muscleGroupId)?.name}
              leading={<span className={`grid h-6 w-6 place-items-center rounded-full border-2 ${on ? 'border-accent bg-accent text-black' : 'border-line'}`}>{on && <Check size={14} strokeWidth={3} />}</span>}
              right={isIn && <span className="text-[13px] text-muted">Added</span>}
              onClick={() => toggle(e.id)}
            />
          )
        })}
        <Row title={<span className="text-accent">{q ? `New exercise “${query.trim()}”` : 'New exercise'}</span>} onClick={() => setCreating(query.trim())} />
      </div>
      <PrimaryButton disabled={selected.length === 0} onClick={() => onAdd(selected)}>
        {selected.length ? `Add ${selected.length}` : 'Add'}
      </PrimaryButton>
    </>
  )
}

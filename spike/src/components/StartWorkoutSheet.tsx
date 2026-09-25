// "Where are you?" Gyms by last visit, nothing preselected. A new gym can be added here.
import { useState } from 'react'
import type { Id } from '../data/model'
import { useStore } from '../data/store'
import { gymsByLastVisit, lastVisit } from '../data/selectors'
import { relativeDay } from '../data/format'
import { ActionRow, GymTag, PrimaryButton, Row, Sheet, TextField } from '../ui'

type Props = { open: boolean; onOpenChange: (open: boolean) => void; onPick: (gymId: Id) => void }

export const StartWorkoutSheet = ({ open, onOpenChange, onPick }: Props) => {
  const state = useStore()
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Where are you?">
      <div className="divide-y divide-line overflow-hidden rounded-2xl bg-card-2">
        {gymsByLastVisit(state).map((gym) => {
          const visit = lastVisit(state, gym.id)
          return <Row key={gym.id} title={<GymTag name={gym.name} />} subtitle={visit ? `Last visit ${relativeDay(visit)}` : 'No visits yet'} onClick={() => onPick(gym.id)} />
        })}
      </div>
      {open && <NewGymInline onCreated={onPick} />}
    </Sheet>
  )
}

const NewGymInline = ({ onCreated }: { onCreated: (id: Id) => void }) => {
  const addGym = useStore((s) => s.addGym)
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState('')
  if (!editing) return <div className="overflow-hidden rounded-2xl bg-card-2"><ActionRow label="New gym" onClick={() => setEditing(true)} /></div>
  return (
    <div className="flex flex-col gap-3">
      <TextField autoFocus placeholder="Gym name" value={name} onChange={(e) => setName(e.target.value)} />
      <PrimaryButton disabled={!name.trim()} onClick={() => onCreated(addGym(name.trim()))}>Add gym and start</PrimaryButton>
    </div>
  )
}

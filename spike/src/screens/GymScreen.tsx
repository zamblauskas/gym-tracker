import { useState } from 'react'
import type { Id } from '../data/model'
import { useStore } from '../data/store'
import { gymById, lastVisit } from '../data/selectors'
import { relativeDay } from '../data/format'
import { ActionRow, GymTag, LargeTitle, NavActions, PrimaryButton, Screen, Sheet, TextField } from '../ui'
import { GymEquipmentList } from '../components/GymEquipmentList'
import { AddEquipmentSheet } from '../components/AddEquipmentSheet'
import { useNav } from '../nav'

export const GymScreen = ({ gymId }: { gymId: Id }) => {
  const state = useStore()
  const { push } = useNav()
  const [sheet, setSheet] = useState<'add' | 'edit' | null>(null)
  const gym = gymById(state, gymId)
  if (!gym) return null
  const visit = lastVisit(state, gymId)
  const close = (open: boolean) => !open && setSheet(null)
  return (
    <Screen right={<NavActions onEdit={() => setSheet('edit')} onAdd={() => setSheet('add')} addLabel="Add equipment" />}>
      <LargeTitle title={<GymTag name={gym.name} />} subtitle={visit ? `Last visit ${relativeDay(visit)}` : 'Not visited yet'} />
      <GymEquipmentList gymId={gymId} />
      <AddEquipmentSheet gymId={gymId} open={sheet === 'add'} onOpenChange={close} onAdded={(exerciseId) => push({ name: 'exercise', exerciseId })} />
      <EditGymSheet gymId={gymId} open={sheet === 'edit'} onOpenChange={close} />
    </Screen>
  )
}

type EditProps = { gymId: Id; open: boolean; onOpenChange: (open: boolean) => void }

const EditGymSheet = ({ gymId, open, onOpenChange }: EditProps) => {
  const state = useStore()
  const { pop } = useNav()
  const [name, setName] = useState(gymById(state, gymId)?.name ?? '')
  const save = () => {
    state.renameGym(gymId, name.trim())
    onOpenChange(false)
  }
  const archive = () => {
    state.archiveGym(gymId)
    onOpenChange(false)
    pop()
  }
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Edit gym">
      <TextField value={name} onChange={(e) => setName(e.target.value)} />
      <PrimaryButton disabled={!name.trim()} onClick={save}>Save</PrimaryButton>
      <div className="overflow-hidden rounded-2xl bg-card-2"><ActionRow tone="move" label="Archive gym" onClick={archive} /></div>
      <p className="text-[13px] text-muted">Archive hides the gym. History stays.</p>
    </Sheet>
  )
}

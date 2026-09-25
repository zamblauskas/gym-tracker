// Flat list per muscle group: "Leg press · Cybex   140 kg · 12–8 reps". A row opens the Exercise page.
import type { Id, Variant } from '../data/model'
import { useStore } from '../data/store'
import { byMuscleGroupId, equipmentOf, exerciseOf, lastPerformance, machineLabel, variantsAtGym, variationTag } from '../data/selectors'
import { relativeDay } from '../data/format'
import { describe } from '../data/display'
import { EquipmentLine, Group, Row } from '../ui'
import { useNav } from '../nav'

export const LastTime = ({ variant }: { variant: Variant }) => {
  const state = useStore()
  const last = lastPerformance(state, variant.id)
  const type = equipmentOf(state, variant)?.type
  if (!last || !type) return <span className="text-[15px] text-muted">New</span>
  const view = describe(last, exerciseOf(state, variant), type)
  return (
    <div className="tabular flex flex-col items-end">
      <span className="text-[17px] font-semibold text-accent">{view.primary.value}</span>
      <span className="text-[13px] text-muted">
        {[view.line, relativeDay(last.session.date)].filter(Boolean).join(' · ')}
      </span>
    </div>
  )
}

export const GymEquipmentList = ({ gymId }: { gymId: Id }) => {
  const state = useStore()
  const { push } = useNav()
  return byMuscleGroupId(state, variantsAtGym(state, gymId)).map(({ group, items }) => (
    <Group key={group.id} header={group.name}>
      {items.map((v) => {
        const exercise = exerciseOf(state, v)
        return (
          <Row
            key={v.id}
            title={exercise?.name}
            subtitle={<EquipmentLine name={machineLabel(state, v)} tag={variationTag(state, v)} />}
            right={<LastTime variant={v} />}
            onClick={() => exercise && push({ name: 'exercise', exerciseId: exercise.id })}
          />
        )
      })}
    </Group>
  ))
}

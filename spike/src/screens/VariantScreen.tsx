// Machine page. Title = equipment, notes = equipment. A switch selects the variation.
// "Last time" and "Earlier" follow the selected variation.
import { useState } from 'react'
import type { Exercise, Equipment, EquipmentType, Id, State, Variant } from '../data/model'
import { useStore } from '../data/store'
import { isBodyWeightBased, equipmentOf, exerciseOf, gymById, lastPerformance, machineLabel, performances, variantById, variantsOfEquipment, variationName, whereOf, type Performance } from '../data/selectors'
import { relativeDay } from '../data/format'
import { Chips, ProgressChart, SessionRow, bestStar, scoresOf, useShowAll } from '../components/SessionRow'
import { describe, isCardio } from '../data/display'
import { Toggle, ActionRow, AllGymsTag, Dotted, GymTag, Group, LargeTitle, NavActions, PrimaryButton, PromptSheet, Screen, Sheet, TextField } from '../ui'

export const VariantScreen = ({ variantId }: { variantId: Id }) => {
  const state = useStore()
  const [selectedId, setSelectedId] = useState(variantId)
  const [sheet, setSheet] = useState<'edit' | 'variation' | null>(null)
  const v = variantById(state, selectedId)
  const item = v && equipmentOf(state, v)
  if (!v || !item) return null
  const variations = variantsOfEquipment(state, item.id)
  const close = (open: boolean) => !open && setSheet(null)
  const addVariation = (name: string) => {
    setSheet(null)
    setSelectedId(state.addVariant(item.id, name))
  }
  return (
    <Screen right={<NavActions onEdit={() => setSheet('edit')} onAdd={() => setSheet('variation')} addLabel="New variation" />}>
      <LargeTitle title={machineLabel(state, v)} subtitle={<Dotted parts={[exerciseOf(state, v)?.name, item.gymId ? <GymTag name={whereOf(state, v)} /> : <AllGymsTag />]} />} />
      {item.notes && <p className="-mt-3 text-[17px] text-muted">{item.notes}</p>}
      {variations.length > 1 && <VariationSwitch variations={variations} selectedId={v.id} onSelect={setSelectedId} />}
      <LastTimeCard last={lastPerformance(state, v.id)} type={item.type} exercise={exerciseOf(state, v)} />
      <ProgressChart scores={scoresOf(performances(state, v.id), exerciseOf(state, v), isBodyWeightBased(item))} cardio={isCardio(exerciseOf(state, v))} />
      <SessionHistory all={performances(state, v.id)} state={state} type={item.type} exercise={exerciseOf(state, v)} bodyBased={isBodyWeightBased(item)} />
      <EditSheet key={v.id} variant={v} item={item} canArchive={variations.length > 1} open={sheet === 'edit'} onOpenChange={close} onArchived={() => setSelectedId(variations.find((x) => x.id !== v.id)?.id ?? v.id)} />
      <PromptSheet open={sheet === 'variation'} onOpenChange={close} title="New variation" placeholder="e.g. Wide grip, Rope, Single leg" hint="Same equipment, other way to use it. It gets its own history." onSubmit={addVariation} />
    </Screen>
  )
}

type SwitchProps = { variations: Variant[]; selectedId: Id; onSelect: (id: Id) => void }

/** Segmented switch of variations. Scrolls sideways if long. Shown only with 2+ variations. */
const VariationSwitch = ({ variations, selectedId, onSelect }: SwitchProps) => (
  <div className="flex items-center gap-2">
    <div className="flex min-w-0 flex-1 overflow-x-auto rounded-[10px] bg-card p-0.5">
      {variations.map((x) => (
        <button key={x.id} onClick={() => onSelect(x.id)} className={`shrink-0 grow rounded-lg px-3 py-1.5 text-[13px] font-semibold ${x.id === selectedId ? 'bg-card-2 text-label shadow' : 'text-muted'}`}>
          {variationName(x)}
        </button>
      ))}
    </div>
  </div>
)

const LastTimeCard = ({ last, type, exercise }: { last: Performance | undefined; type: EquipmentType; exercise: Exercise | undefined }) => {
  if (!last) return <div className="rounded-2xl bg-card p-5 text-[17px] text-muted">No history yet. Your first entry sets the baseline.</div>
  const view = describe(last, exercise, type)
  return (
    <div className="flex flex-col gap-4 rounded-2xl bg-card p-5">
      <div className="text-[13px] font-semibold uppercase tracking-wide text-muted">Last time · {relativeDay(last.session.date)}</div>
      <div className="tabular flex gap-8">
        <Metric value={view.primary.value} label={view.primary.label} />
        <Metric value={view.secondary.value} label={view.secondary.label} />
      </div>
      <Chips items={view.chips} />
    </div>
  )
}

const Metric = ({ value, label }: { value: string; label: string }) => (
  <div className="flex flex-col">
    <span className="text-[13px] text-muted">{label}</span>
    <span className="text-[28px] font-bold leading-tight text-accent">{value}</span>
  </div>
)

/** All workouts except the newest (that one is the Last time card). */
const SessionHistory = ({ all, state, type, exercise, bodyBased }: { all: Performance[]; state: State; type: EquipmentType; exercise: Exercise | undefined; bodyBased: boolean }) => {
  const { visible, more } = useShowAll(all.slice(1))
  if (visible.length === 0) return null
  return (
    <Group header="Earlier">
      {visible.map((p, k) => (
        <SessionRow key={p.session.id} date={p.session.date} gymName={gymById(state, p.session.gymId)?.name} view={describe(p, exercise, type)} notes={p.notes} badge={bestStar(scoresOf(all, exercise, bodyBased), k + 1)} />
      ))}
      {more}
    </Group>
  )
}

type EditProps = { variant: Variant; item: Equipment; canArchive: boolean; open: boolean; onOpenChange: (open: boolean) => void; onArchived: () => void }

const SectionLabel = ({ children }: { children: string }) => (
  <div className="text-[13px] font-semibold uppercase tracking-wide text-muted">{children}</div>
)

/** Two labeled sections: the equipment (all variations) and the selected variation. */
const EditSheet = ({ variant, item, canArchive, open, onOpenChange, onArchived }: EditProps) => {
  const state = useStore()
  const [brand, setBrand] = useState(item.brand)
  const [notes, setNotes] = useState(item.notes)
  const [bodyBased, setBodyBased] = useState(item.includesBodyWeight)
  const [name, setName] = useState(variant.name)
  const save = () => {
    state.updateEquipment(item.id, { brand: brand.trim(), notes: notes.trim(), includesBodyWeight: bodyBased })
    state.renameVariant(variant.id, name.trim())
    onOpenChange(false)
  }
  const archive = () => {
    state.archiveVariant(variant.id)
    onOpenChange(false)
    onArchived()
  }
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Edit">
      <SectionLabel>{`${item.type} · all variations`}</SectionLabel>
      <TextField placeholder="Brand" value={brand} onChange={(e) => setBrand(e.target.value)} />
      <TextField placeholder="Notes (e.g. seat 4)" value={notes} onChange={(e) => setNotes(e.target.value)} />
      {item.type !== 'Bodyweight' && <Toggle on={bodyBased} onChange={setBodyBased} label="Load includes body weight" hint="Assisted machines: enter the assistance as a negative weight." />}
      <SectionLabel>This variation</SectionLabel>
      <TextField placeholder="Standard" value={name} onChange={(e) => setName(e.target.value)} />
      <PrimaryButton onClick={save}>Save</PrimaryButton>
      {canArchive && <div className="overflow-hidden rounded-2xl bg-card-2"><ActionRow tone="move" label={`Archive “${variationName(variant)}”`} onClick={archive} /></div>}
    </Sheet>
  )
}

// Add equipment. Context pre-fills what it can; the sheet asks only for the rest.
// Steps: [exercise, if not given] → type → [gym, if Machine/Cable and not given] → brand + variation.
import { useState, type ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { EQUIPMENT_TYPES, isShared, type EquipmentType, type Id } from '../data/model'
import { useStore } from '../data/store'
import { activeExercises, exerciseById, gymById, gymsByLastVisit, muscleGroupById, variantsOfEquipment } from '../data/selectors'
import { Toggle, AllGymsTag, Dotted, GymTag, PrimaryButton, Row, SearchField, Sheet, TextField } from '../ui'
import { ExerciseFields } from './ExerciseForm'

type Props = {
  /** From a Gym page. Machine and Cable go to this gym without asking. */
  gymId?: Id
  /** From an Exercise page. Skips the exercise step. */
  exerciseId?: Id
  open: boolean
  onOpenChange: (open: boolean) => void
  onAdded: (exerciseId: Id, variantId: Id) => void
}

type Step =
  | { kind: 'exercise' }
  | { kind: 'newExercise'; name: string }
  | { kind: 'type'; exerciseId: Id }
  | { kind: 'gym'; exerciseId: Id; type: EquipmentType }
  | { kind: 'brand'; exerciseId: Id; type: EquipmentType; gymId: Id }

const firstStep = (exerciseId?: Id): Step => (exerciseId ? { kind: 'type', exerciseId } : { kind: 'exercise' })

const TITLES: Record<Step['kind'], string> = {
  exercise: 'Add equipment',
  newExercise: 'New exercise',
  type: 'What is it?',
  gym: 'Which gym?',
  brand: 'Which machine?',
}

export const AddEquipmentSheet = ({ gymId, exerciseId, open, onOpenChange, onAdded }: Props) => {
  const state = useStore()
  const [step, setStep] = useState<Step>(firstStep(exerciseId))
  const close = (next: boolean) => {
    onOpenChange(next)
    if (!next) setStep(firstStep(exerciseId))
  }
  const finish = (exId: Id, variantId: Id) => {
    close(false)
    onAdded(exId, variantId)
  }
  const toBrandOrGym = (exId: Id, type: EquipmentType) =>
    gymId ? setStep({ kind: 'brand', exerciseId: exId, type, gymId }) : setStep({ kind: 'gym', exerciseId: exId, type })
  const pickType = (exId: Id, type: EquipmentType) => (isShared(type) ? finish(exId, addShared(exId, type)) : toBrandOrGym(exId, type))
  const addShared = (exId: Id, type: EquipmentType): Id => {
    const existing = state.equipment.find((q) => !q.archived && q.exerciseId === exId && q.type === type)
    const first = existing && variantsOfEquipment(state, existing.id)[0]
    return first?.id ?? state.addEquipment({ exerciseId: exId, type, gymId: null, brand: '', notes: '', variantName: '' })
  }
  return (
    <Sheet open={open} onOpenChange={close} title={TITLES[step.kind]}>
      {step.kind === 'exercise' && <PickExercise onPick={(id) => setStep({ kind: 'type', exerciseId: id })} onCreate={(name) => setStep({ kind: 'newExercise', name })} />}
      {step.kind === 'newExercise' && (
        <ExerciseFields initial={{ name: step.name, muscleGroupId: '' }} submitLabel="Next" onSubmit={(f) => setStep({ kind: 'type', exerciseId: state.addExercise(f) })} />
      )}
      {step.kind === 'type' && <PickType gymId={gymId} exerciseId={step.exerciseId} onPick={(t) => pickType(step.exerciseId, t)} />}
      {step.kind === 'gym' && <PickGym onPick={(g) => setStep({ ...step, kind: 'brand', gymId: g })} />}
      {step.kind === 'brand' && <BrandStep gymId={step.gymId} exerciseId={step.exerciseId} type={step.type} onDone={(v) => finish(step.exerciseId, v)} />}
    </Sheet>
  )
}

const PickExercise = ({ onPick, onCreate }: { onPick: (id: Id) => void; onCreate: (name: string) => void }) => {
  const state = useStore()
  const [query, setQuery] = useState('')
  const q = query.trim()
  const matches = activeExercises(state).filter((e) => e.name.toLowerCase().includes(q.toLowerCase()))
  return (
    <>
      <SearchField value={query} onChange={setQuery} placeholder="Search exercises" />
      <div className="divide-y divide-line overflow-hidden rounded-2xl bg-card-2">
        {matches.map((e) => <Row key={e.id} title={e.name} subtitle={muscleGroupById(state, e.muscleGroupId)?.name} onClick={() => onPick(e.id)} />)}
        <Row title={<span className="text-accent">{q ? `New exercise “${q}”` : 'New exercise'}</span>} onClick={() => onCreate(q)} />
      </div>
    </>
  )
}

const TYPE_HINTS: Record<EquipmentType, string> = {
  Machine: 'One gym',
  Cable: 'One gym',
  Dumbbells: 'Same in all gyms',
  Barbell: 'Same in all gyms',
  Kettlebell: 'Same in all gyms',
  Bodyweight: 'Same in all gyms · weight = added or assisted',
}

const ChoiceList = ({ items, onPick }: { items: { id: string; title: ReactNode; hint?: ReactNode }[]; onPick: (id: string) => void }) => (
  <div className="divide-y divide-line overflow-hidden rounded-2xl bg-card-2">
    {items.map((x) => (
      <button key={x.id} onClick={() => onPick(x.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-line">
        <span className="flex flex-1 flex-col"><span className="text-[17px]">{x.title}</span>{x.hint && <span className="text-[13px] text-muted">{x.hint}</span>}</span>
        <ChevronRight size={18} className="text-muted/60" />
      </button>
    ))}
  </div>
)

const PickType = ({ gymId, exerciseId, onPick }: { gymId?: Id; exerciseId: Id; onPick: (t: EquipmentType) => void }) => {
  const state = useStore()
  const hint = (t: EquipmentType): ReactNode =>
    isShared(t) ? <AllGymsTag label={TYPE_HINTS[t]} /> : gymId ? <GymTag name={gymById(state, gymId)?.name} /> : TYPE_HINTS[t]
  return (
    <>
      <div className="text-[15px] text-muted">{exerciseById(state, exerciseId)?.name}</div>
      <ChoiceList items={EQUIPMENT_TYPES.map((t) => ({ id: t, title: t, hint: hint(t) }))} onPick={(t) => onPick(t as EquipmentType)} />
    </>
  )
}

const PickGym = ({ onPick }: { onPick: (gymId: Id) => void }) => {
  const state = useStore()
  return <ChoiceList items={gymsByLastVisit(state).map((g) => ({ id: g.id, title: <GymTag name={g.name} /> }))} onPick={onPick} />
}

type BrandProps = { gymId: Id; exerciseId: Id; type: EquipmentType; onDone: (variantId: Id) => void }

const BrandStep = ({ gymId, exerciseId, type, onDone }: BrandProps) => {
  const state = useStore()
  const [brand, setBrand] = useState('')
  const [variation, setVariation] = useState('')
  const [bodyBased, setBodyBased] = useState(false)
  const add = () => onDone(state.addEquipment({ exerciseId, type, gymId, brand: brand.trim(), notes: '', variantName: variation.trim(), includesBodyWeight: bodyBased }))
  return (
    <>
      <div className="text-[15px] text-muted"><Dotted parts={[exerciseById(state, exerciseId)?.name, type, <GymTag name={gymById(state, gymId)?.name} />]} /></div>
      <TextField autoFocus placeholder={type === 'Cable' ? 'Brand (optional)' : 'Brand (e.g. Hammer Strength)'} value={brand} onChange={(e) => setBrand(e.target.value)} />
      <TextField placeholder="Variation (optional): e.g. Wide grip, Rope, Single leg" value={variation} onChange={(e) => setVariation(e.target.value)} />
      <Toggle on={bodyBased} onChange={setBodyBased} label="Load includes body weight" hint="Assisted machines: enter the assistance as a negative weight." />
      <PrimaryButton disabled={type === 'Machine' && !brand.trim()} onClick={add}>Add</PrimaryButton>
    </>
  )
}

// Exercise fields (name + muscle group menu) shared by create and edit flows.
import { useState } from 'react'
import type { Id } from '../data/model'
import { useStore } from '../data/store'
import { Chip, PrimaryButton, PromptSheet, Segmented, SelectField, Sheet, TextField } from '../ui'
import { DEFAULT_CARDIO, EFFORT_IDS, METRICS, TARGET_IDS, type CardioConfig, type EffortId } from '../data/metrics'

const NEW_GROUP = '__new__'

/** Pull-down menu of groups. The last item "New group…" creates one in place. */
export const GroupSelect = ({ value, onChange }: { value: Id; onChange: (id: Id) => void }) => {
  const groups = useStore((s) => s.muscleGroups)
  const addMuscleGroup = useStore((s) => s.addMuscleGroup)
  const [prompt, setPrompt] = useState(false)
  const select = (v: string) => (v === NEW_GROUP ? setPrompt(true) : onChange(v))
  const create = (name: string) => {
    onChange(addMuscleGroup(name))
    setPrompt(false)
  }
  return (
    <>
      <SelectField value={value} onChange={select}>
        {value === '' && <option value="">Choose muscle group</option>}
        {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        <option value={NEW_GROUP}>New group…</option>
      </SelectField>
      <PromptSheet open={prompt} onOpenChange={setPrompt} title="New muscle group" placeholder="e.g. Glutes" onSubmit={create} />
    </>
  )
}

type Fields = { name: string; muscleGroupId: Id; cardio?: CardioConfig }
type ExerciseFieldsProps = { initial?: Fields; submitLabel: string; onSubmit: (fields: Fields) => void }

const KINDS = ['Strength', 'Cardio'] as const

export const ExerciseFields = ({ initial, submitLabel, onSubmit }: ExerciseFieldsProps) => {
  const [name, setName] = useState(initial?.name ?? '')
  const [groupId, setGroupId] = useState(initial?.muscleGroupId ?? '')
  const [cardio, setCardio] = useState<CardioConfig | undefined>(initial?.cardio)
  const setKind = (k: (typeof KINDS)[number]) => setCardio(k === 'Cardio' ? cardio ?? DEFAULT_CARDIO : undefined)
  return (
    <>
      <TextField autoFocus={!initial?.name} placeholder="Exercise name (e.g. Hip thrust)" value={name} onChange={(e) => setName(e.target.value)} />
      <GroupSelect value={groupId} onChange={setGroupId} />
      <Segmented options={KINDS} value={cardio ? 'Cardio' : 'Strength'} onChange={setKind} />
      {cardio && <CardioFields value={cardio} onChange={setCardio} />}
      <PrimaryButton disabled={!name.trim() || !groupId} onClick={() => onSubmit({ name: name.trim(), muscleGroupId: groupId, cardio })}>
        {submitLabel}
      </PrimaryButton>
    </>
  )
}

const Label = ({ children }: { children: string }) => <span className="px-1 text-[13px] font-semibold uppercase tracking-wide text-muted">{children}</span>

/** Target: exactly one (how much). Effort: any number (how hard). */
const CardioFields = ({ value, onChange }: { value: CardioConfig; onChange: (c: CardioConfig) => void }) => {
  const toggle = (m: EffortId) =>
    onChange({ ...value, effort: value.effort.includes(m) ? value.effort.filter((x) => x !== m) : EFFORT_IDS.filter((x) => x === m || value.effort.includes(x)) })
  return (
    <div className="flex flex-col gap-2">
      <Label>Target · how much</Label>
      <Segmented options={TARGET_IDS.map((t) => METRICS[t].label)} value={METRICS[value.target].label} onChange={(l) => onChange({ ...value, target: TARGET_IDS.find((t) => METRICS[t].label === l) ?? 'time' })} />
      <Label>Effort · how hard (optional)</Label>
      <div className="flex flex-wrap gap-2">
        {EFFORT_IDS.map((m) => <Chip key={m} on={value.effort.includes(m)} onClick={() => toggle(m)}>{METRICS[m].label}</Chip>)}
      </div>
      <p className="px-1 text-[13px] text-muted">You log the target and the effort values for each part of the session. Progress = more target at the same effort, or more effort.</p>
    </div>
  )
}

type NewExerciseSheetProps = { open: boolean; onOpenChange: (open: boolean) => void; onCreated: (id: Id) => void }

export const NewExerciseSheet = ({ open, onOpenChange, onCreated }: NewExerciseSheetProps) => {
  const addExercise = useStore((s) => s.addExercise)
  const create = (fields: Fields) => {
    onOpenChange(false)
    onCreated(addExercise(fields))
  }
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="New exercise">
      {open && <ExerciseFields submitLabel="Create" onSubmit={create} />}
      <p className="text-[13px] text-muted">Add equipment later, at the gym.</p>
    </Sheet>
  )
}

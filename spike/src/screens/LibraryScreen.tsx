// Library: Exercises (grouped by muscle group) | Gyms.
// Nav bar (standard iOS): Exercises = Edit (edit mode for groups) + "+" (new exercise). Gyms = "+" (new gym).
import { useState } from 'react'
import type { Exercise, Id, State } from '../data/model'
import { useStore } from '../data/store'
import { programById, nextRoutineIn, routinesOf, activeExercises, activeGyms, gymById, lastVisit, ownEquipmentCount } from '../data/selectors'
import { relativeDay } from '../data/format'
import { AllGymsTag, GymTag, ProgramTag, Group, LargeTitle, NavActions, PromptSheet, Row, Screen, SearchField, Segmented } from '../ui'
import { NewExerciseSheet } from '../components/ExerciseForm'
import { GroupEditor } from '../components/GroupEditor'
import { DragList } from '../components/DragList'
import { useNav } from '../nav'

const SEGMENTS = ['Exercises', 'Programs', 'Gyms'] as const
type Segment = (typeof SEGMENTS)[number]

export const LibraryScreen = () => {
  const state = useStore()
  const { push } = useNav()
  const [segment, setSegment] = useState<Segment>('Exercises')
  const [editing, setEditing] = useState(false)
  const [adding, setAdding] = useState(false)
  const switchTo = (s: Segment) => {
    setSegment(s)
    setEditing(false)
  }
  const createProgram = (name: string) => {
    setAdding(false)
    push({ name: 'program', programId: state.addProgram(name) })
  }
  const createGym = (name: string) => {
    setAdding(false)
    push({ name: 'gym', gymId: state.addGym(name) })
  }
  const actions =
    segment === 'Exercises' ? <NavActions onEdit={() => setEditing(!editing)} editing={editing} onAdd={() => setAdding(true)} addLabel="New exercise" />
    : segment === 'Programs' ? <NavActions onEdit={() => setEditing(!editing)} editing={editing} onAdd={() => setAdding(true)} addLabel="New program" />
    : <NavActions onAdd={() => setAdding(true)} addLabel="New gym" />
  return (
    <Screen right={actions}>
      <LargeTitle title="Library" />
      <Segmented options={SEGMENTS} value={segment} onChange={switchTo} />
      {segment === 'Exercises' && (editing ? <GroupEditor /> : <ExerciseCatalog />)}
      {segment === 'Programs' && (editing ? <ProgramOrder /> : <ProgramList />)}
      {segment === 'Gyms' && <GymList />}
      <NewExerciseSheet open={adding && segment === 'Exercises'} onOpenChange={setAdding} onCreated={(exerciseId) => push({ name: 'exercise', exerciseId })} />
      <PromptSheet open={adding && segment === 'Programs'} onOpenChange={setAdding} title="New program" placeholder="e.g. Home" hint="It starts as not active. Make it active when it is ready." onSubmit={createProgram} />
      <PromptSheet open={adding && segment === 'Gyms'} onOpenChange={setAdding} title="New gym" placeholder="Gym name" hint="No need to list the machines now. Add them when you use them." onSubmit={createGym} />
    </Screen>
  )
}

type Availability = { gyms: string[]; freeWeights: string[] }

/** Where an exercise can be done: gyms with a machine or cable, and free weight types (any gym). */
const availability = (s: State, e: Exercise): Availability => {
  const items = s.equipment.filter((q) => !q.archived && q.exerciseId === e.id)
  return {
    gyms: [...new Set(items.filter((q) => q.gymId !== null).map((q) => gymById(s, q.gymId)?.name ?? ''))],
    freeWeights: [...new Set(items.filter((q) => q.gymId === null).map((q) => q.type))],
  }
}

/** Gyms and equipment look different: pin tags for gyms, dumbbell tags for free weights. */
const AvailabilityLine = ({ value }: { value: Availability }) => {
  if (value.gyms.length === 0 && value.freeWeights.length === 0) return <span>No equipment yet</span>
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
      {value.gyms.map((g) => <GymTag key={g} name={g} />)}
      {value.freeWeights.map((t) => <AllGymsTag key={t} label={t} />)}
    </span>
  )
}

const ExerciseCatalog = () => {
  const state = useStore()
  const { push } = useNav()
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const matches = activeExercises(state).filter((e) => e.name.toLowerCase().includes(q))
  const open = (exerciseId: Id) => push({ name: 'exercise', exerciseId })
  return (
    <>
      <SearchField value={query} onChange={setQuery} placeholder="Search exercises" />
      {state.muscleGroups.map((g) => {
        const items = matches.filter((e) => e.muscleGroupId === g.id)
        if (items.length === 0) return null
        return (
          <Group key={g.id} header={g.name}>
            {items.map((e) => <Row key={e.id} title={e.name} subtitle={<AvailabilityLine value={availability(state, e)} />} onClick={() => open(e.id)} />)}
          </Group>
        )
      })}
      {q && matches.length === 0 && <p className="text-center text-muted">No exercise matches “{query}”.</p>}
    </>
  )
}

const GymList = () => {
  const state = useStore()
  const { push } = useNav()
  const subtitle = (id: Id) => {
    const visit = lastVisit(state, id)
    return `${ownEquipmentCount(state, id)} machines · ${visit ? `last visit ${relativeDay(visit)}` : 'not visited'}`
  }
  return (
    <Group>
      {activeGyms(state).map((gym) => <Row key={gym.id} title={<GymTag name={gym.name} />} subtitle={subtitle(gym.id)} onClick={() => push({ name: 'gym', gymId: gym.id })} />)}
    </Group>
  )
}

/** Edit mode: drag ≡ to set the order. Today shows active programs in this order. */
const ProgramOrder = () => {
  const state = useStore()
  const live = state.programs.filter((p) => !p.archived)
  return (
    <>
      <DragList keys={live.map((p) => p.id)} onChange={state.reorderPrograms} render={(id) => <span className="text-[17px]"><ProgramTag name={programById(state, id)?.name} /></span>} />
      <p className="px-1 text-[13px] text-muted">Today shows active programs in this order.</p>
    </>
  )
}

/** In the user's order. Active and not active are labeled. */
const ProgramList = () => {
  const state = useStore()
  const { push } = useNav()
  const live = state.programs.filter((p) => !p.archived)
  return (
    <Group footer="Start a routine from Today.">
      {live.map((p) => {
        const next = p.active ? nextRoutineIn(state, p) : undefined
        const count = routinesOf(state, p).length
        return (
          <Row
            key={p.id}
            title={<ProgramTag name={p.name} />}
            subtitle={`${count} routines${next ? ` · next: ${next.name}` : ''}`}
            right={<span className={`text-[13px] font-semibold ${p.active ? 'text-accent' : 'text-muted'}`}>{p.active ? 'Active' : 'Not active'}</span>}
            onClick={() => push({ name: 'program', programId: p.id })}
          />
        )
      })}
    </Group>
  )
}

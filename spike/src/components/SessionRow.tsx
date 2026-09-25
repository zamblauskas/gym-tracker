// One past session of one variation. Same language as the "Last time" card:
// header = date + gym, summary on the right (green weight range, grey reps), then set chips.
import { useState, type ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { shortDate } from '../data/format'
import type { Described } from '../data/display'
import { ActionRow, GymTag, WorkoutNote } from '../ui'
import type { Performance } from '../data/selectors'
import { performanceBest } from '../data/progress'
import { totalEffort } from '../data/effort'
import { isCardio, metricsOf } from '../data/display'
import type { Exercise } from '../data/model'
import { TrendChart } from './Progress'

/** One chip per set (strength) or segment (cardio). */
export const Chips = ({ items }: { items: string[] }) => (
  <div className="tabular flex flex-wrap gap-1.5">
    {items.map((x, i) => (
      <span key={i} className="rounded-lg bg-card-2 px-2.5 py-1 text-[15px]">{x}</span>
    ))}
  </div>
)

type Props = {
  date: number
  gymName: string | undefined
  view: Described
  /** Equipment line, when the list mixes equipment (Exercise page). */
  equipment?: ReactNode
  notes?: string
  /** Change of the best set against the workout before. */
  badge?: ReactNode
  onClick?: () => void
}

export const SessionRow = ({ date, gymName, view, equipment, notes, badge, onClick }: Props) => {
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag onClick={onClick} className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-card-2">
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col">
            <span className="flex items-center gap-2 text-[15px] font-semibold">{shortDate(date)}{badge}</span>
            <span className="text-[13px] text-muted"><GymTag name={gymName} /></span>
          </div>
          <div className="tabular flex shrink-0 flex-col items-end">
            <span className="text-[15px] font-semibold text-accent">{view.primary.value}</span>
            <span className="text-[13px] text-muted">{view.line}</span>
          </div>
        </div>
        {equipment && <div className="text-[15px] text-muted">{equipment}</div>}
        <Chips items={view.chips} />
        {notes && <WorkoutNote text={notes} />}
      </div>
      {onClick && <ChevronRight size={18} className="shrink-0 text-muted/60" />}
    </Tag>
  )
}

/** First `limit` items, plus a "Show all N" row that reveals the rest. */
export const useShowAll = <T,>(items: T[], limit = 10): { visible: T[]; more: ReactNode } => {
  const [all, setAll] = useState(false)
  const hidden = items.length - limit
  if (all || hidden <= 0) return { visible: items, more: null }
  return {
    visible: items.slice(0, limit),
    more: <ActionRow label={`Show all ${items.length}`} onClick={() => setAll(true)} />,
  }
}

/** One score per workout, newest first: best set (strength) or total effort (cardio). Never shown as a number. */
export const scoresOf = (history: Performance[], exercise: Exercise | undefined, bodyBased: boolean): (number | undefined)[] =>
  history.map((p) => (isCardio(exercise) ? totalEffort(p.segments ?? [], metricsOf(exercise)) : performanceBest(p, bodyBased)))

/** Chart of the scores, oldest left. Label: "Best set" or "Effort". */
export const ProgressChart = ({ scores, cardio }: { scores: (number | undefined)[]; cardio: boolean }) => {
  const values = scores.filter((x): x is number => x !== undefined).reverse()
  if (values.length < 2) return null
  return (
    <div className="flex flex-col gap-1 rounded-2xl bg-card-2 p-4">
      <div className="flex items-baseline justify-between">
        <span className="text-[13px] font-semibold uppercase tracking-wide text-muted">{cardio ? 'Effort' : 'Best set'} per workout</span>
        <span className="text-[13px] text-muted">{values.length} workouts</span>
      </div>
      <TrendChart values={values} />
    </div>
  )
}

/** ★ on the row with the best score ever (only when there are 2+ workouts). */
export const bestStar = (scores: (number | undefined)[], k: number): ReactNode => {
  const values = scores.filter((x): x is number => x !== undefined)
  const best = Math.max(...values)
  return values.length > 1 && scores[k] === best ? <span className="text-accent" title="Best ever">★</span> : undefined
}

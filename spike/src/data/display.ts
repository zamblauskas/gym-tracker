// How one recorded exercise (strength sets or cardio segments) is shown. One place for every screen.
import type { EquipmentType, Exercise, WorkSet } from './model'
import { METRICS, cardioMetrics, formatMetric, formatSummary, summarizeSegments, type MetricId, type Segment } from './metrics'
import { formatSet, repsRange, weightRange } from './format'

export type Recorded = { sets: WorkSet[]; segments?: Segment[] }

export type Described = {
  /** Big value with its label: "Weight 15–20 kg" or "Time 30 min". Green in the UI. */
  primary: { label: string; value: string }
  /** Second value: "Reps 12–8" or "Summary 5.8 km/h · 9.3 %". */
  secondary: { label: string; value: string }
  /** Short second line for lists: "12–8 reps" or "5.8 km/h · 9.3 %". */
  line: string
  /** One chip per set or segment. */
  chips: string[]
}

export const isCardio = (exercise: Exercise | undefined): boolean => !!exercise?.cardio

/** Cardio metrics in input order (target first). [] for strength. */
export const metricsOf = (exercise: Exercise | undefined): MetricId[] => (exercise?.cardio ? cardioMetrics(exercise.cardio) : [])

const describeCardio = (segments: Segment[], exercise: Exercise): Described => {
  const metrics = metricsOf(exercise)
  const target = metrics[0]
  const summary = summarizeSegments(segments, metrics)
  const rest = formatSummary(summary, metrics.slice(1))
  return {
    primary: { label: METRICS[target].label, value: formatMetric(target, summary[target] ?? 0) },
    secondary: { label: 'Summary', value: rest || '—' },
    line: rest,
    chips: segments.map((seg) => metrics.filter((m) => seg[m] !== undefined).map((m) => formatMetric(m, seg[m]!)).join(' · ')),
  }
}

const describeStrength = (sets: WorkSet[], type: EquipmentType): Described => ({
  primary: { label: 'Weight', value: sets.length ? weightRange(sets, type) : '—' },
  secondary: { label: 'Reps', value: repsRange(sets) || '—' },
  line: sets.length ? `${repsRange(sets)} reps` : '',
  chips: sets.map((x) => formatSet(x, type)),
})

export const describe = (rec: Recorded, exercise: Exercise | undefined, type: EquipmentType): Described =>
  isCardio(exercise) && exercise ? describeCardio(rec.segments ?? [], exercise) : describeStrength(rec.sets, type)

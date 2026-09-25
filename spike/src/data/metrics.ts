// Cardio metrics: a fixed list. Each has a unit and a summary form over the segments of one workout.
export const METRIC_IDS = ['time', 'speed', 'incline', 'level', 'distance', 'calories', 'cadence'] as const
export type MetricId = (typeof METRIC_IDS)[number]

/** total = sum over segments. average = time-weighted average. */
export type MetricDef = { label: string; unit: string; summary: 'total' | 'average'; step: number }

export const METRICS: Record<MetricId, MetricDef> = {
  time: { label: 'Time', unit: 'min', summary: 'total', step: 1 },
  speed: { label: 'Speed', unit: 'km/h', summary: 'average', step: 0.1 },
  incline: { label: 'Incline', unit: '%', summary: 'average', step: 0.5 },
  level: { label: 'Level', unit: '', summary: 'average', step: 1 },
  distance: { label: 'Distance', unit: 'km', summary: 'total', step: 0.1 },
  calories: { label: 'Calories', unit: 'kcal', summary: 'total', step: 1 },
  cadence: { label: 'Cadence', unit: 'spm', summary: 'average', step: 1 },
}

/** Target = how much you did (one, required). Effort = how hard (optional, any number). */
export const TARGET_IDS = ['time', 'distance', 'calories'] as const
export type TargetId = (typeof TARGET_IDS)[number]
export const EFFORT_IDS = ['speed', 'incline', 'level', 'cadence'] as const
export type EffortId = (typeof EFFORT_IDS)[number]

/** Cardio exercise configuration. Default: target time, no effort metrics. */
export type CardioConfig = { target: TargetId; effort: EffortId[] }

export const DEFAULT_CARDIO: CardioConfig = { target: 'time', effort: [] }

/** Input and display order: the target first, then the effort metrics. */
export const cardioMetrics = (c: CardioConfig): MetricId[] => [c.target, ...c.effort]

/** One cardio segment: the target value, plus a value for each effort metric. */
export type Segment = Partial<Record<MetricId, number>>

const round1 = (n: number) => Math.round(n * 10) / 10

/** "5.5 km/h", "level 9", "30 min". */
export const formatMetric = (id: MetricId, value: number): string => {
  const v = round1(value)
  return id === 'level' ? `level ${v}` : `${v} ${METRICS[id].unit}`.trim()
}

/** One value per metric for a whole workout: totals, and averages weighted by the target (metrics[0]). */
export const summarizeSegments = (segments: Segment[], metrics: MetricId[]): Partial<Record<MetricId, number>> => {
  const weight = (s: Segment) => s[metrics[0]] ?? 0
  const totalTime = segments.reduce((a, s) => a + weight(s), 0)
  const value = (id: MetricId): number | undefined => {
    const has = segments.filter((s) => s[id] !== undefined)
    if (has.length === 0) return undefined
    if (METRICS[id].summary === 'total') return has.reduce((a, s) => a + (s[id] ?? 0), 0)
    return totalTime ? has.reduce((a, s) => a + (s[id] ?? 0) * weight(s), 0) / totalTime : undefined
  }
  return Object.fromEntries(metrics.map((id) => [id, value(id)]).filter(([, v]) => v !== undefined))
}

/** "30 min · 5.8 km/h · 9.3 %" in the exercise's metric order. */
export const formatSummary = (summary: Partial<Record<MetricId, number>>, metrics: MetricId[]): string =>
  metrics.flatMap((id) => (summary[id] === undefined ? [] : [formatMetric(id, summary[id]!)])).join(' · ')

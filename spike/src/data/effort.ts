// Cardio effort. One number per segment, so a segment can beat "Previous" and a workout can be charted.
// Chain of Responsibility: the first rule whose metrics the exercise has computes the effort.
import { METRICS, type MetricId, type Segment } from './metrics'

/** One rule. needs = effort metrics the exercise must have. amount = the target value of the segment. */
type EffortRule = { needs: MetricId[]; effort: (seg: Segment, amount: number | undefined) => number | undefined }

/** Minutes. Derived from distance ÷ speed when time is missing. */
const minutes = (seg: Segment): number | undefined =>
  seg.time ?? (seg.distance !== undefined && seg.speed ? (seg.distance / seg.speed) * 60 : undefined)

/**
 * ACSM metabolic equations. speed in m/min, grade as a fraction.
 * Walking (< 7 km/h): VO2 = 0.1·v + 1.8·v·grade + 3.5. Running: VO2 = 0.2·v + 0.9·v·grade + 3.5. METs = VO2 / 3.5.
 */
export const mets = (speedKmh: number, inclinePct = 0): number => {
  const v = (speedKmh * 1000) / 60
  const grade = inclinePct / 100
  const vo2 = speedKmh < 7 ? 0.1 * v + 1.8 * v * grade + 3.5 : 0.2 * v + 0.9 * v * grade + 3.5
  return vo2 / 3.5
}

const times = (a: number | undefined, b: number | undefined) => (a === undefined || b === undefined ? undefined : a * b)

/** Order matters: physics first, then our scores, then the plain amount. The first rule that gives a value wins. */
const RULES: EffortRule[] = [
  { needs: ['speed'], effort: (s) => (s.speed === undefined ? undefined : times(mets(s.speed, s.incline), minutes(s))) },
  { needs: ['level'], effort: (s, amount) => times(s.level, amount) },
  { needs: ['cadence'], effort: (s, amount) => times(s.cadence, amount) },
  { needs: [], effort: (_, amount) => amount },
]

export const segmentEffort = (seg: Segment, metrics: MetricId[]): number | undefined => {
  const amount = seg[metrics[0]]
  for (const rule of RULES) {
    if (!rule.needs.every((m) => metrics.includes(m))) continue
    const value = rule.effort(seg, amount)
    if (value !== undefined) return value
  }
  return undefined
}

export const totalEffort = (segments: Segment[], metrics: MetricId[]): number | undefined => {
  const values = segments.map((s) => segmentEffort(s, metrics)).filter((x): x is number => x !== undefined)
  return values.length ? values.reduce((a, b) => a + b, 0) : undefined
}

/** Metrics that raise the effort when increased (the "levers"), for the Beat hint. */
const LEVERS: MetricId[] = ['time', 'distance', 'speed', 'incline', 'level', 'cadence', 'calories']

/**
 * For each lever: the smallest increase (in its input step) that beats `previous`, keeping the other values.
 * Example: 41 min, or 4.7 km/h, or 13 %.
 */
export const beatHints = (current: Segment, previous: number | undefined, metrics: MetricId[]): { metric: MetricId; value: number }[] => {
  if (previous === undefined) return []
  const levers = LEVERS.filter((m) => metrics.includes(m) && current[m] !== undefined)
  return levers.flatMap((m) => {
    const step = METRICS[m].step
    for (let k = 1; k <= 200; k++) {
      const value = Math.round(((current[m] ?? 0) + k * step) * 10) / 10
      const effort = segmentEffort({ ...current, [m]: value }, metrics)
      if (effort !== undefined && effort > previous + 1e-9) return [{ metric: m, value }]
      if (effort === undefined) return []
    }
    return []
  })
}

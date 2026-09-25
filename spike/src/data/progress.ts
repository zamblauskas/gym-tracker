// Strength progress. Pure functions.
// Rule: a set beats "Previous" (same set number, last time on this variation) when its estimated 1RM is higher.
// The estimate is never shown. It is used for the ✓, for "New best", and for the chart.
import type { WorkSet } from './model'
import type { Performance } from './selectors'

/** What a set's weight means. bodyBased = load includes body weight. bodyWeight = logged for that workout. */
export type Load = { bodyBased: boolean; bodyWeight?: number }

/** The weight actually moved. Example: assisted −34 kg at 80 kg body weight = 46 kg. NaN if body weight is unknown. */
export const effectiveWeight = (weight: number, load: Load): number =>
  load.bodyBased ? (load.bodyWeight ?? NaN) + weight : weight

/** Epley estimated 1RM. RIR is a note only and is not used. */
export const e1rm = (set: WorkSet, load: Load): number | undefined => {
  const w = effectiveWeight(set.weight, load)
  return w > 0 ? w * (1 + set.reps / 30) : undefined
}

/** Each past workout uses its own logged body weight. */
export const loadOf = (p: Performance, bodyBased: boolean): Load => ({ bodyBased, bodyWeight: p.session.bodyWeight })

const defined = <T,>(xs: (T | undefined)[]): T[] => xs.filter((x): x is T => x !== undefined)

export const sessionBest = (sets: WorkSet[], load: Load): number | undefined => {
  const values = defined(sets.map((x) => e1rm(x, load)))
  return values.length ? Math.max(...values) : undefined
}

export const performanceBest = (p: Performance, bodyBased: boolean): number | undefined => sessionBest(p.sets, loadOf(p, bodyBased))

/** Previous = the same set number in the most recent workout on this variation. */
export const previousSet = (history: Performance[], setIndex: number): { set: WorkSet; load: (b: boolean) => Load } | undefined => {
  const p = history[0]
  const set = p?.sets[setIndex]
  return set && { set, load: (b) => loadOf(p, b) }
}

/** ✓ rule: strictly higher estimate than Previous. */
export const beats = (value: number | undefined, previous: number | undefined): boolean =>
  value !== undefined && previous !== undefined && value > previous + 1e-9

/** Best estimate ever on this variation. */
export const bestEver = (history: Performance[], bodyBased: boolean): number | undefined => {
  const values = defined(history.map((p) => performanceBest(p, bodyBased)))
  return values.length ? Math.max(...values) : undefined
}

/** Reps needed at this weight to beat `base`. One hint only. */
export const repsToBeat = (base: number | undefined, weight: number, load: Load): number | undefined => {
  const w = effectiveWeight(weight, load)
  if (!base || !(w > 0)) return undefined
  // + 1e-9: float error must not make an equal set look like a better one.
  const reps = Math.floor((base / w - 1) * 30 + 1e-9) + 1
  return reps > 0 && reps <= 30 ? reps : undefined
}

/** Index of today's best set (highest estimate). */
export const bestSetIndex = (sets: WorkSet[], load: Load): number => {
  const values = sets.map((x) => e1rm(x, load) ?? -Infinity)
  return values.indexOf(Math.max(...values))
}

/** Work = Σ weight moved × reps (body weight included when the load includes it). */
export const work = (sets: WorkSet[], load: Load): number =>
  sets.reduce((a, x) => {
    const w = effectiveWeight(x.weight, load)
    return w > 0 ? a + w * x.reps : a
  }, 0)

export const mostWorkEver = (history: Performance[], bodyBased: boolean): number | undefined => {
  const values = history.map((p) => work(p.sets, loadOf(p, bodyBased))).filter((x) => x > 0)
  return values.length ? Math.max(...values) : undefined
}

/** Today's records against all earlier workouts on this variation. bestSet = the set that made the new best. */
export const records = (sets: WorkSet[], load: Load, history: Performance[]): { bestSet?: WorkSet; mostWork: boolean } => {
  const best = sessionBest(sets, load)
  return {
    bestSet: beats(best, bestEver(history, load.bodyBased)) ? sets[bestSetIndex(sets, load)] : undefined,
    mostWork: beats(work(sets, load), mostWorkEver(history, load.bodyBased)),
  }
}

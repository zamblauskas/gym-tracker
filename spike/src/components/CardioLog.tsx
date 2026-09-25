// Cardio in a workout. Same pattern as strength sets:
// Previous column (same segment last time), ✓ when the segment's effort is higher, and a Beat hint for each lever.
import { useState } from 'react'
import { Check, Trash2 } from 'lucide-react'
import type { Exercise, WorkoutEntry } from '../data/model'
import { METRICS, formatMetric, type MetricId, type Segment } from '../data/metrics'
import { beatHints, segmentEffort } from '../data/effort'
import type { Performance } from '../data/selectors'
import { useStore } from '../data/store'
import { metricsOf } from '../data/display'

type Props = { index: number; entry: WorkoutEntry; exercise: Exercise; history: Performance[] }

const formatSegment = (seg: Partial<Segment>, metrics: MetricId[]) =>
  metrics.filter((m) => seg[m] !== undefined).map((m) => formatMetric(m, seg[m]!)).join(' · ')

export const CardioLog = ({ index, entry, exercise, history }: Props) => {
  const metrics = metricsOf(exercise)
  const previous = (i: number) => history[0]?.segments?.[i]
  return (
    <>
      <LoggedSegments index={index} entry={entry} metrics={metrics} previous={previous} />
      <SegmentEntry key={`${index}-${entry.segments.length}`} index={index} entry={entry} metrics={metrics} previous={previous} />
    </>
  )
}

type Previous = (i: number) => Segment | undefined

const LoggedSegments = ({ index, entry, metrics, previous }: { index: number; entry: WorkoutEntry; metrics: MetricId[]; previous: Previous }) => {
  const deleteSegment = useStore((s) => s.deleteSegment)
  if (entry.segments.length === 0) return null
  return (
    <div className="overflow-hidden rounded-2xl bg-card">
      <div className="grid grid-cols-[28px_1fr_1fr_56px] px-4 pb-1 pt-3 text-[12px] font-semibold uppercase tracking-wide text-muted">
        <span>#</span><span>Previous</span><span>Today</span><span />
      </div>
      <div className="divide-y divide-line">
        {entry.segments.map((seg, i) => {
          const prev = previous(i)
          const better = prev && (segmentEffort(seg, metrics) ?? 0) > (segmentEffort(prev, metrics) ?? Infinity) + 1e-9
          return (
            <div key={i} className="tabular grid grid-cols-[28px_1fr_1fr_56px] items-center gap-x-2 px-4 py-3">
              <span className="font-semibold text-muted">{i + 1}</span>
              <span className="text-[15px] text-muted">{prev ? formatSegment(prev, metrics) : '—'}</span>
              <span className="text-[15px]">{formatSegment(seg, metrics)}</span>
              <span className="flex items-center justify-end gap-2">
                {better && <Check size={20} strokeWidth={3} className="text-accent" aria-label="More effort than previous" />}
                <button onClick={() => deleteSegment(index, i)} aria-label="Delete" className="text-muted"><Trash2 size={17} /></button>
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** Pre-filled from Previous (same segment last time), else from the last segment today. */
const SegmentEntry = ({ index, entry, metrics, previous }: { index: number; entry: WorkoutEntry; metrics: MetricId[]; previous: Previous }) => {
  const logSegment = useStore((s) => s.logSegment)
  const n = entry.segments.length
  const prev = previous(n)
  const prefill: Partial<Segment> = prev ?? entry.segments[n - 1] ?? {}
  const [values, setValues] = useState<Partial<Record<MetricId, string>>>(Object.fromEntries(metrics.map((m) => [m, prefill[m] === undefined ? '' : String(prefill[m])])))
  const current = Object.fromEntries(metrics.filter((m) => values[m] !== '' && values[m] !== undefined).map((m) => [m, Number(values[m])])) as Segment
  const valid = Number(values[metrics[0]]) > 0
  const hints = prev ? beatHints(current, segmentEffort(prev, metrics), metrics) : []
  return (
    <div className="flex flex-col gap-2">
      <div className="grid items-end gap-2" style={{ gridTemplateColumns: `repeat(${metrics.length}, minmax(0, 1fr)) auto` }}>
        {metrics.map((m) => (
          <label key={m} className="flex min-w-0 flex-col gap-1 text-[13px] text-muted">
            <span className="truncate">{METRICS[m].unit || METRICS[m].label.toLowerCase()}</span>
            <input inputMode="decimal" value={values[m] ?? ''} onChange={(e) => setValues({ ...values, [m]: e.target.value })} className="tabular h-[50px] w-full min-w-0 rounded-xl bg-card px-1 text-center text-[20px] font-semibold text-label focus:outline-2 focus:outline-accent" />
          </label>
        ))}
        <button disabled={!valid} onClick={() => logSegment(index, current)} className="h-[50px] rounded-xl bg-accent px-4 text-[17px] font-semibold text-black disabled:opacity-30">Log</button>
      </div>
      <span className="tabular text-[13px] text-muted">
        {prev ? <>Previous #{n + 1}: {formatSegment(prev, metrics)}{hints.length > 0 && <> · Beat: <span className="text-label">{hints.map((h) => formatMetric(h.metric, h.value)).join(', or ')}</span></>}</> : metrics.length > 1 ? `Log one row each time you change ${metrics.slice(1).map((m) => METRICS[m].label.toLowerCase()).join(' or ')}.` : 'Log one row per part of your session.'}
      </span>
    </div>
  )
}

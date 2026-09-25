// Generic drag-to-reorder list with an optional remove button per row.
// data-vaul-no-drag: inside a sheet, a drag here must not close the sheet.
import { useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { GripVertical, MinusCircle } from 'lucide-react'

type Props<K extends string | number> = {
  keys: K[]
  render: (key: K) => ReactNode
  onChange: (keys: K[]) => void
  /** Return false to disable remove for a row. Omit to hide remove. */
  canRemove?: (key: K) => boolean
}

export const DragList = <K extends string | number>({ keys, render, onChange, canRemove }: Props<K>) => {
  const [dragging, setDragging] = useState<K | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const move = (e: PointerEvent) => {
    if (dragging === null || !ref.current) return
    const rows = [...ref.current.children] as HTMLElement[]
    const target = rows.findIndex((r) => e.clientY < r.getBoundingClientRect().bottom)
    onChange(moveTo(keys, dragging, target < 0 ? rows.length - 1 : target))
  }
  return (
    <div ref={ref} data-vaul-no-drag className="divide-y divide-line overflow-hidden rounded-2xl bg-card-2">
      {keys.map((k) => (
        <div key={k} className={`flex items-center gap-3 px-4 py-3 ${dragging === k ? 'bg-line' : ''}`}>
          {canRemove && (
            <button aria-label="Remove" disabled={!canRemove(k)} onClick={() => onChange(keys.filter((x) => x !== k))} className="disabled:opacity-20">
              <MinusCircle size={22} className="text-move" />
            </button>
          )}
          <div className="min-w-0 flex-1">{render(k)}</div>
          <span
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setDragging(k) }}
            onPointerMove={move}
            onPointerUp={() => setDragging(null)}
            className="cursor-grab touch-none p-1 text-muted"
            aria-label="Drag to reorder"
          >
            <GripVertical size={22} />
          </span>
        </div>
      ))}
    </div>
  )
}

const moveTo = <K,>(keys: K[], key: K, to: number): K[] => {
  const rest = keys.filter((x) => x !== key)
  return [...rest.slice(0, to), key, ...rest.slice(to)]
}

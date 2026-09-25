// Display helpers. Pure functions.
import type { EquipmentType, WorkSet } from './model'

const range = (from: string, to: string): string => (from === to ? from : `${from}–${to}`)

const signed = (n: number): string => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '')

/** Bodyweight: "BW", "BW +10", "BW −34". Others: "20". */
const weightValue = (weight: number, type: EquipmentType): string =>
  type === 'Bodyweight' ? `BW${signed(weight) && ' ' + signed(weight)}` : `${weight}`

/** "15–20 kg" (lowest to highest). Bodyweight: "BW", "BW +5–10 kg", "BW −39–−34 kg". */
export const weightRange = (sets: WorkSet[], type: EquipmentType): string => {
  const weights = sets.map((x) => x.weight)
  const [min, max] = [Math.min(...weights), Math.max(...weights)]
  if (type !== 'Bodyweight') return `${range(`${min}`, `${max}`)} kg`
  if (min === 0 && max === 0) return 'BW'
  if (min === max) return `BW ${signed(min)} kg`
  // Same sign: "BW +5–10 kg", "BW −39–34 kg". Mixed: "BW −5–+5 kg".
  const sameSign = Math.sign(min) === Math.sign(max)
  const to = sameSign ? `${Math.abs(max)}` : signed(max) || '0'
  return `BW ${range(signed(min) || '0', to)} kg`
}

/** "12–8" (first set to last set, in the order done). */
export const repsRange = (sets: WorkSet[]): string =>
  sets.length === 0 ? '' : range(`${sets[0].reps}`, `${sets[sets.length - 1].reps}`)

export const formatSet = (x: WorkSet, type: EquipmentType): string => `${weightValue(x.weight, type)} × ${x.reps}`

const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
const DAY = 24 * 60 * 60 * 1000

/** "today", "yesterday", "3 days ago", "2 weeks ago". */
export const relativeDay = (date: number): string => {
  const days = Math.round((date - Date.now()) / DAY)
  return Math.abs(days) < 14 ? rtf.format(days, 'day') : rtf.format(Math.round(days / 7), 'week')
}

export const shortDate = (date: number): string =>
  new Date(date).toLocaleDateString('en', { weekday: 'short', day: 'numeric', month: 'short' })

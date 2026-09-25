// Progress UI: the trend chart.

/** Line of one score per workout, oldest left. No axis numbers: the shape is the message. */
export const TrendChart = ({ values }: { values: number[] }) => {
  if (values.length < 2) return null
  const [w, h, pad] = [300, 80, 8]
  const min = Math.min(...values)
  const span = Math.max(...values) - min || 1
  const x = (i: number) => pad + (i * (w - 2 * pad)) / (values.length - 1)
  const y = (v: number) => h - pad - ((v - min) / span) * (h - 2 * pad)
  const line = values.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join(' ')
  const area = `${line} L${x(values.length - 1)},${h} L${x(0)},${h} Z`
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-20 w-full" aria-hidden>
      <path d={area} className="fill-accent/10" />
      <path d={line} className="fill-none stroke-accent" strokeWidth={2.5} strokeLinejoin="round" />
      {values.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={i === values.length - 1 ? 4.5 : 3} className="fill-accent" />)}
    </svg>
  )
}

import { useEffect, useRef, useState } from 'react'
import { useInView } from '../hooks/useInView'

const COUNT_DURATION = 900

/** Eases from the last shown value to `target` once `active` is true. */
function useCountUp(target, active) {
  const [value, setValue] = useState(0)
  const shown = useRef(0)

  useEffect(() => {
    if (!active) return undefined
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const from = shown.current
    const start = performance.now()

    let frame = requestAnimationFrame(function tick(now) {
      const t = reduced ? 1 : Math.min(1, (now - start) / COUNT_DURATION)
      const next = Math.round(from + (target - from) * (1 - (1 - t) ** 3))
      shown.current = next
      setValue(next)
      if (t < 1) frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [target, active])

  return value
}

function Stat({ label, value, accent, active }) {
  const shown = useCountUp(value, active)
  return (
    <div className="px-4 py-5 sm:px-5">
      <dt className="label text-[10px]">{label}</dt>
      <dd className={`mt-2 font-display text-4xl font-medium leading-none lining-nums tabular-nums ${accent}`}>
        {shown}
      </dd>
    </div>
  )
}

export default function StatsBar({ stats }) {
  const [ref, inView] = useInView({ threshold: 0.4 })
  const items = [
    { label: 'Going', value: stats.going, accent: 'text-gold' },
    { label: 'Maybe', value: stats.maybe, accent: 'text-terracotta' },
    { label: 'Expected', value: stats.totalHeadcount, accent: 'text-cream' },
  ]

  return (
    <dl
      ref={ref}
      className="grid grid-cols-3 divide-x divide-cream/10 overflow-hidden rounded-2xl border border-cream/10 bg-night/50"
    >
      {items.map((item) => (
        <Stat key={item.label} {...item} active={inView} />
      ))}
    </dl>
  )
}

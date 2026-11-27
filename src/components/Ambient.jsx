/**
 * Decorative background icons for a section. `motion` picks the animation style:
 * twinkle · sway (hanging from a thread) · rise · drift.
 * The parent section needs `relative isolate`.
 */
export default function Ambient({ items, motion }) {
  return (
    <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
      {items.map(({ Icon, className, duration, delay = '0s', hang }, i) => (
        <span
          key={i}
          className={`ambient-${motion} absolute ${className}`}
          style={{
            '--amb-duration': duration,
            '--amb-delay': delay,
            ...(hang && { top: `${hang}px`, '--thread': `${hang}px` }),
          }}
        >
          {hang && (
            <span
              className="absolute bottom-full left-1/2 w-px -translate-x-1/2 bg-linear-to-b from-transparent to-current"
              style={{ height: `${hang}px` }}
            />
          )}
          <Icon className="h-full w-full" strokeWidth={1.25} />
        </span>
      ))}
    </div>
  )
}

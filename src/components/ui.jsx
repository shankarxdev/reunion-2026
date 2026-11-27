import { useInView } from '../hooks/useInView'

/*
 * Line-drawing details. `draw-reveal` / `grow-reveal*` animate when an ancestor gets
 * `.is-visible` (Reveal or SectionThread); `draw-in` animates as soon as it mounts.
 */

/** Fades content up once when it first scrolls into view. */
export function Reveal({ as: Tag = 'div', delay = 0, className = '', style, children, ...rest }) {
  const [ref, visible] = useInView()

  return (
    <Tag
      ref={ref}
      className={`reveal ${visible ? 'is-visible' : ''} ${className}`}
      style={{ '--reveal-delay': `${delay}ms`, ...style }}
      {...rest}
    >
      {children}
    </Tag>
  )
}

/** Hand-drawn gold swash. */
export function Flourish({ className = '', delay = 450, onMount = false }) {
  return (
    <svg
      className={`block h-3 text-gold/60 ${className}`}
      viewBox="0 0 240 16"
      fill="none"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        className={onMount ? 'draw-in' : 'draw-reveal'}
        style={{ '--d': `${delay}ms` }}
        d="M4 10C60 2 118 14 174 7S228 6 236 4"
        pathLength="1"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

const CORNERS = [
  'left-3 top-3',
  'right-3 top-3 rotate-90',
  'right-3 bottom-3 rotate-180',
  'left-3 bottom-3 -rotate-90',
]

/** Art-deco corner brackets for a `relative` card. */
export function CornerAccents({ onMount = false }) {
  return (
    <span className="pointer-events-none absolute inset-0 text-gold/45" aria-hidden="true">
      {CORNERS.map((position, i) => (
        <svg key={position} className={`absolute h-5 w-5 ${position}`} viewBox="0 0 20 20" fill="none">
          <path
            className={onMount ? 'draw-in' : 'draw-reveal'}
            style={{ '--d': `${300 + i * 140}ms` }}
            d="M1 19V7a6 6 0 0 1 6-6h12"
            pathLength="1"
            stroke="currentColor"
            strokeLinecap="round"
          />
        </svg>
      ))}
    </span>
  )
}

/** Gold diamond and falling thread that hangs from the top edge of a `relative` section. */
export function SectionThread() {
  const [ref, visible] = useInView({ threshold: 0, rootMargin: '0px 0px -20% 0px' })

  return (
    <div
      ref={ref}
      className={`pointer-events-none absolute left-1/2 top-0 flex -translate-x-1/2 flex-col items-center ${
        visible ? 'is-visible' : ''
      }`}
      aria-hidden="true"
    >
      <span className="h-px w-16 bg-linear-to-r from-transparent via-gold/50 to-transparent grow-reveal" />
      <span className="diamond-reveal -mt-[5px] h-2.5 w-2.5 rotate-45 border border-gold/70 bg-night" />
      <span className="relative mt-1 h-9 w-px overflow-hidden sm:h-14">
        <span className="grow-reveal-y absolute inset-0 origin-top bg-linear-to-b from-gold/60 to-transparent" />
        <span className="thread-dot absolute inset-x-0 top-0 h-3 bg-gold/80" />
      </span>
    </div>
  )
}

export function SectionHeading({ kicker, title, children, align = 'left' }) {
  const centered = align === 'center'
  return (
    <div className={centered ? 'mx-auto max-w-xl text-center' : 'max-w-xl'}>
      <p
        className={`flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.28em] text-gold ${
          centered ? 'justify-center' : ''
        }`}
      >
        <span className="grow-reveal h-px w-8 origin-right bg-gold/50" aria-hidden="true" />
        {kicker}
        {centered && <span className="grow-reveal h-px w-8 origin-left bg-gold/50" aria-hidden="true" />}
      </p>
      <h2 className="mt-3 font-display text-4xl font-medium leading-[1.05] text-cream sm:text-5xl">
        {title}
      </h2>
      <Flourish className={`mt-3 w-28 sm:w-36 ${centered ? 'mx-auto' : ''}`} />
      {children && <p className="mt-4 text-[15px] leading-relaxed text-mist">{children}</p>}
    </div>
  )
}

export function Ornament({ className = '' }) {
  return (
    <div className={`flex items-center justify-center gap-3 text-gold ${className}`} aria-hidden="true">
      <span className="grow-reveal h-px w-16 origin-right bg-linear-to-r from-transparent to-gold/60" />
      <svg className="diamond-reveal" width="9" height="9" viewBox="0 0 10 10">
        <path d="M5 0L10 5L5 10L0 5Z" fill="currentColor" />
      </svg>
      <span className="grow-reveal h-px w-16 origin-left bg-linear-to-l from-transparent to-gold/60" />
    </div>
  )
}

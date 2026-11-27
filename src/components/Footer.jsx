import { Sparkle, Star } from 'lucide-react'
import { useEvent } from '../hooks/useEventSettings'
import ShareButton from './ShareButton'
import { Flourish, Ornament, Reveal } from './ui'

const INNER_ORBIT = [
  { Icon: Sparkle, position: 'left-1/2 top-0', size: 'h-4 w-4', tone: 'text-gold/60', delay: '0s' },
  { Icon: Star, position: 'left-full top-1/2', size: 'h-2.5 w-2.5', tone: 'text-cream/40', delay: '-1.5s' },
  { Icon: Sparkle, position: 'left-[15%] top-[85%]', size: 'h-3 w-3', tone: 'text-gold/50', delay: '-3s' },
]

const OUTER_ORBIT = [
  { Icon: Star, position: 'left-[85%] top-[15%]', size: 'h-3 w-3', tone: 'text-gold/40', delay: '-2s' },
  { Icon: Sparkle, position: 'left-0 top-1/2', size: 'h-3.5 w-3.5', tone: 'text-cream/30', delay: '-4s' },
  { Icon: Star, position: 'left-[60%] top-full', size: 'h-2.5 w-2.5', tone: 'text-gold/40', delay: '-0.8s' },
]

function Orbit({ items, className, reverse = false, duration }) {
  return (
    <div
      className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full ${
        reverse ? 'orbit-spin-reverse' : 'orbit-spin'
      } ${className}`}
      style={{ '--orbit-duration': duration }}
    >
      {items.map(({ Icon, position, size, tone, delay }, i) => (
        <span key={i} className={`absolute -translate-x-1/2 -translate-y-1/2 ${position}`}>
          <span
            className={`ambient-twinkle block ${size} ${tone}`}
            style={{ '--amb-duration': '4.5s', '--amb-delay': delay }}
          >
            <Icon className="h-full w-full" strokeWidth={1.25} />
          </span>
        </span>
      ))}
    </div>
  )
}

export default function Footer() {
  const { event } = useEvent()
  const hostsParts = event.hosts.split(/\s*&\s*/)

  return (
    <footer className="relative isolate overflow-hidden border-t border-cream/[0.06] pb-28 pt-14 sm:pb-32 sm:pt-20 lg:pb-20">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[300px]" aria-hidden="true">
        <Orbit
          items={INNER_ORBIT}
          duration="90s"
          className="h-[300px] w-[300px] border border-gold/[0.07] sm:h-[380px] sm:w-[380px]"
        />
        <Orbit
          items={OUTER_ORBIT}
          reverse
          duration="140s"
          className="hidden h-[560px] w-[560px] border border-dashed border-cream/[0.05] sm:block"
        />
      </div>

      <Reveal className="page-container flex flex-col items-center text-center">
        <Ornament />
        <p className="mt-8 font-display text-4xl italic text-cream sm:text-5xl">
          {hostsParts[0]}
          {hostsParts[1] ? (
            <>
              {' '}
              <span className="text-gold">&amp;</span> {hostsParts[1]}
            </>
          ) : null}
        </p>
        <Flourish delay={700} className="mt-3 w-44" />
        <p className="mt-4 text-sm text-mist">
          {event.dateLabel} <span className="mx-1.5 text-mist/50">·</span> {event.timeLabel}
        </p>
        <ShareButton className="mt-8 sm:mt-10" />
        <p className="mt-8 text-xs text-mist/60 sm:mt-12">Can&apos;t wait to see you there.</p>
      </Reveal>
    </footer>
  )
}

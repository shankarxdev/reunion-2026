import { ArrowRight, CalendarPlus, Moon, Sparkle, Star } from 'lucide-react'
import { useEvent } from '../hooks/useEventSettings'
import { buildGoogleCalendarUrl, splitTitle } from '../lib/event'
import Ambient from './Ambient'
import Countdown from './Countdown'
import { Flourish } from './ui'

const STARS = [
  { Icon: Sparkle, className: 'left-[8%] top-[18%] h-5 w-5 text-gold/50', duration: '4.5s', delay: '0s' },
  { Icon: Star, className: 'left-[17%] top-[60%] h-3 w-3 text-cream/40', duration: '3.5s', delay: '-1.2s' },
  { Icon: Sparkle, className: 'left-[29%] top-[11%] hidden h-3 w-3 text-cream/40 sm:block', duration: '5s', delay: '-2.4s' },
  { Icon: Sparkle, className: 'left-[5%] bottom-[14%] hidden h-4 w-4 text-gold/40 sm:block', duration: '6s', delay: '-3s' },
  { Icon: Star, className: 'left-[42%] bottom-[7%] hidden h-2.5 w-2.5 text-gold/50 sm:block', duration: '4s', delay: '-0.6s' },
  { Icon: Star, className: 'right-[31%] top-[13%] h-2.5 w-2.5 text-gold/50', duration: '3.8s', delay: '-1.8s' },
  { Icon: Sparkle, className: 'right-[7%] top-[40%] h-6 w-6 text-gold/40', duration: '5.5s', delay: '-2s' },
  { Icon: Star, className: 'right-[19%] top-[70%] h-3.5 w-3.5 text-cream/40', duration: '4.2s', delay: '-3.4s' },
  { Icon: Sparkle, className: 'right-[5%] bottom-[10%] hidden h-3 w-3 text-cream/40 sm:block', duration: '3.6s', delay: '-0.9s' },
]

const MOON = [
  { Icon: Moon, className: 'right-[13%] top-[14%] h-9 w-9 text-gold/25 sm:h-11 sm:w-11', duration: '14s' },
]

function Rings() {
  return (
    <svg
      className="orbit-spin pointer-events-none absolute left-1/2 top-[44%] -z-10 h-[980px] w-[980px] -translate-x-1/2 -translate-y-1/2 text-cream/[0.05]"
      style={{ '--orbit-duration': '240s' }}
      viewBox="0 0 980 980"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="490" cy="490" r="300" stroke="currentColor" />
      <circle cx="490" cy="490" r="390" stroke="currentColor" />
      <circle cx="490" cy="490" r="480" stroke="currentColor" strokeDasharray="2 10" />
    </svg>
  )
}

export default function Hero() {
  const { event } = useEvent()
  const { main, sub } = splitTitle(event.title)
  const titleWords = main.split(/\s+/).filter(Boolean)
  const cityShort = event.city.split(',')[0]

  return (
    <section id="top" className="relative isolate overflow-hidden">
      <div className="hero-glow pointer-events-none absolute inset-0 -z-10" aria-hidden="true" />
      <Rings />
      <Ambient items={STARS} motion="twinkle" />
      <Ambient items={MOON} motion="drift" />

      <div className="page-container flex min-h-[100svh] flex-col items-center justify-center pb-12 pt-24 text-center sm:pb-16 sm:pt-28 md:pb-24">
        <div
          className="hosts-seal flex flex-col items-center"
          style={{ '--d': '40ms' }}
          aria-label={`Hosted by ${event.hosts}`}
        >
          <div className="hosts-portrait relative">
            <span className="hosts-aura" aria-hidden="true" />
            <svg
              className="hosts-orbit pointer-events-none absolute inset-[-14%] text-gold/35"
              viewBox="0 0 100 100"
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx="50"
                cy="50"
                r="48.5"
                stroke="currentColor"
                strokeWidth="0.55"
                strokeDasharray="1.2 3.8"
                pathLength="100"
              />
            </svg>
            <div className="hosts-frame relative h-[7.25rem] w-[7.25rem] sm:h-[9.25rem] sm:w-[9.25rem]">
              <img
                src="/hosts-circle.png"
                alt=""
                width={148}
                height={148}
                className="hosts-photo h-full w-full rounded-full object-cover"
                decoding="async"
              />
              <span className="hosts-rim" aria-hidden="true" />
            </div>
          </div>

          <p
            className="hero-in mt-5 font-display text-[1.7rem] font-medium italic leading-none tracking-wide text-cream sm:mt-6 sm:text-2xl"
            style={{ '--d': '240ms' }}
          >
            {event.hosts}
          </p>
          <Flourish onMount delay={520} className="mt-3 w-24 sm:w-28" />
        </div>

        <p
          className="track-in mt-8 text-[11px] font-semibold uppercase tracking-[0.3em] text-gold/90 sm:mt-9"
          style={{ animationDelay: '480ms' }}
        >
          {event.dateLabel} <span className="mx-2 text-gold/45">·</span> {cityShort}
        </p>

        <h1 className="mt-5 font-display font-medium text-cream sm:mt-6" aria-label={event.title}>
          <span
            className="block text-[3.4rem] leading-[0.95] tracking-tight sm:text-7xl lg:text-[6.75rem]"
            aria-hidden="true"
          >
            {titleWords.map((word, i) => (
              <span key={`${word}-${i}`}>
                <span className="word-mask">
                  <span className="word-rise" style={{ '--d': `${520 + i * 110}ms` }}>
                    {word}
                  </span>
                </span>
                {i < titleWords.length - 1 && ' '}
              </span>
            ))}
          </span>
          {sub ? (
            <span className="mt-4 flex flex-col items-center" aria-hidden="true">
              <span
                className="hero-in text-shimmer text-3xl italic sm:text-4xl lg:text-5xl"
                style={{ '--d': '820ms' }}
              >
                {sub}
              </span>
              <Flourish onMount delay={1180} className="mt-1 w-40 sm:w-56" />
            </span>
          ) : (
            <Flourish onMount delay={1180} className="mx-auto mt-4 w-40 sm:w-56" />
          )}
        </h1>

        <p
          className="hero-in mt-7 max-w-md text-[15px] leading-relaxed text-mist sm:max-w-lg sm:text-base"
          style={{ '--d': '760ms' }}
        >
          After a year in Canada, Shankar is home. An evening with the people who matter most —
          and you&apos;re on the list.
        </p>

        <div
          className="hero-in mt-8 flex w-full sm:mt-10 flex-col gap-3 sm:w-auto sm:flex-row"
          style={{ '--d': '860ms' }}
        >
          <a href="#rsvp" className="btn btn-primary">
            RSVP now
            <ArrowRight className="h-4 w-4" />
          </a>
          <a
            href={buildGoogleCalendarUrl(event)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-ghost"
          >
            <CalendarPlus className="h-4 w-4 text-gold" />
            Add to calendar
          </a>
        </div>

        <div className="hero-in mt-10 w-full max-w-2xl sm:mt-16" style={{ '--d': '960ms' }}>
          <Countdown />
        </div>
      </div>

      <div className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 md:block">
        <a
          href="#details"
          className="hero-in flex flex-col items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.3em] text-mist/70 transition-colors hover:text-cream"
          style={{ '--d': '1400ms' }}
          aria-label="Scroll to event details"
        >
          Scroll
          <span className="relative h-10 w-px overflow-hidden bg-cream/15">
            <span className="scroll-dot absolute inset-x-0 top-0 h-3 bg-gold" />
          </span>
        </a>
      </div>
    </section>
  )
}

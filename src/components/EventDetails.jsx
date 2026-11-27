import { Clock8, Diamond, HeartHandshake, LampCeiling, Landmark, Shirt, Star } from 'lucide-react'
import { useMemo } from 'react'
import { useEvent } from '../hooks/useEventSettings'
import Ambient from './Ambient'
import { CornerAccents, Flourish, Reveal, SectionHeading, SectionThread } from './ui'
import VenueCard from './VenueCard'

const LANTERNS = [
  { Icon: LampCeiling, hang: 96, className: 'left-[4%] h-8 w-8 text-gold/25', duration: '7s', delay: '0s' },
  { Icon: Diamond, hang: 150, className: 'left-[12%] hidden h-4 w-4 text-gold/25 sm:block', duration: '6s', delay: '-2s' },
  { Icon: Star, hang: 64, className: 'left-[20%] hidden h-3.5 w-3.5 text-cream/20 lg:block', duration: '8s', delay: '-4s' },
  { Icon: Star, hang: 170, className: 'right-[20%] hidden h-3.5 w-3.5 text-cream/20 lg:block', duration: '7.5s', delay: '-1s' },
  { Icon: Diamond, hang: 72, className: 'right-[12%] hidden h-4 w-4 text-gold/25 sm:block', duration: '6.5s', delay: '-3s' },
  { Icon: LampCeiling, hang: 124, className: 'right-[4%] h-8 w-8 text-gold/25', duration: '8s', delay: '-5s' },
]

function DateFeature({ startIso }) {
  const date = useMemo(
    () =>
      Object.fromEntries(
        new Intl.DateTimeFormat('en-US', {
          timeZone: 'Asia/Kolkata',
          weekday: 'long',
          day: '2-digit',
          month: 'long',
          year: 'numeric',
        })
          .formatToParts(new Date(startIso))
          .map(({ type, value }) => [type, value]),
      ),
    [startIso],
  )

  return (
    <div className="relative flex flex-col items-center justify-center overflow-hidden border-b border-cream/10 px-6 py-10 text-center sm:px-8 sm:py-14 lg:border-b-0 lg:border-r">
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_60%_at_50%_45%,rgb(214_174_98/0.12),transparent_70%)]"
        aria-hidden="true"
      />
      <p className="label text-gold">{date.weekday}</p>
      <p className="text-shimmer shimmer-loop mt-2 font-display text-[6rem] font-medium leading-[0.85] lining-nums sm:text-[9rem]">
        {date.day}
      </p>
      <p className="mt-3 font-display text-3xl italic text-cream">{date.month}</p>
      <p className="mt-1 text-xs font-semibold tracking-[0.4em] text-mist">{date.year}</p>
      <Flourish className="mx-auto mt-5 w-28" delay={700} />
    </div>
  )
}

function DetailRow({ icon: Icon, label, value, sub, delay }) {
  return (
    <Reveal delay={delay} className="group relative flex items-center gap-4 px-5 py-4 sm:gap-5 sm:px-9 sm:py-6">
      <span
        className="absolute inset-y-5 left-0 w-px origin-center scale-y-0 bg-gold transition-[scale] duration-500 group-hover:scale-y-100"
        aria-hidden="true"
      />
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-gold/25 text-gold transition-colors duration-300 group-hover:bg-gold group-hover:text-night">
        <Icon className="h-4 w-4" strokeWidth={1.6} />
      </span>
      <div className="min-w-0">
        <dt className="label">{label}</dt>
        <dd className="mt-1 font-display text-2xl font-medium leading-snug text-cream transition-colors duration-300 group-hover:text-gold-bright">
          {value}
        </dd>
        {sub && <dd className="text-sm text-mist">{sub}</dd>}
      </div>
    </Reveal>
  )
}

export default function EventDetails() {
  const { event } = useEvent()
  const [cityName, ...cityRest] = event.city.split(', ')
  const details = [
    { icon: Clock8, label: 'Time', value: event.timeLabel, sub: 'Dinner, drinks & music till late' },
    { icon: Shirt, label: 'Dress code', value: event.dressCode, sub: 'Dress to dance' },
    { icon: Landmark, label: 'City', value: cityName, sub: cityRest.join(', ') },
    { icon: HeartHandshake, label: 'Hosted by', value: event.hosts, sub: 'Can’t wait to see you' },
  ]

  return (
    <section id="details" className="relative isolate scroll-mt-16 py-16 sm:py-24 lg:py-32">
      <Ambient items={LANTERNS} motion="sway" />
      <SectionThread />
      <div className="page-container">
        <Reveal>
          <SectionHeading kicker="The evening" title="Worth coming home for" align="center">
            Old friends, good food and music till late. Here&apos;s everything you need for the
            night.
          </SectionHeading>
        </Reveal>

        <Reveal delay={80} className="mt-8 sm:mt-14">
          <div className="relative isolate overflow-hidden rounded-3xl border border-cream/10 bg-night-2/60">
            <CornerAccents />
            <div className="grid lg:grid-cols-[0.85fr_1.15fr]">
              <DateFeature startIso={event.startIso} />
              <dl className="divide-y divide-cream/10">
                {details.map((detail, i) => (
                  <DetailRow key={detail.label} {...detail} delay={150 + i * 90} />
                ))}
              </dl>
            </div>
          </div>
        </Reveal>

        <Reveal delay={120} className="mt-4">
          <VenueCard />
        </Reveal>
      </div>
    </section>
  )
}

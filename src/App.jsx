import { Feather, Heart, Mail, MailOpen, Send, Ticket } from 'lucide-react'
import Ambient from './components/Ambient'
import EventDetails from './components/EventDetails'
import Footer from './components/Footer'
import GuestWall from './components/GuestWall'
import Hero from './components/Hero'
import MobileBar from './components/MobileBar'
import Nav from './components/Nav'
import RsvpForm from './components/RsvpForm'
import StatsBar from './components/StatsBar'
import { Reveal, SectionHeading, SectionThread } from './components/ui'
import { useRsvps } from './hooks/useRsvps'
const LETTERS = [
  { Icon: Mail, className: 'left-[5%] bottom-[22%] h-7 w-7 text-gold/20', duration: '17s', delay: '0s' },
  { Icon: Heart, className: 'left-[18%] bottom-[8%] h-4 w-4 text-terracotta/30', duration: '14s', delay: '-5s' },
  { Icon: Feather, className: 'left-[34%] bottom-[38%] hidden h-6 w-6 text-cream/15 lg:block', duration: '19s', delay: '-9s' },
  { Icon: Ticket, className: 'right-[44%] bottom-[12%] hidden h-5 w-5 text-gold/20 lg:block', duration: '16s', delay: '-3s' },
  { Icon: MailOpen, className: 'right-[4%] bottom-[30%] h-6 w-6 text-gold/20', duration: '18s', delay: '-12s' },
  { Icon: Heart, className: 'right-[16%] bottom-[6%] hidden h-3.5 w-3.5 text-terracotta/30 sm:block', duration: '13s', delay: '-7s' },
  { Icon: Send, className: 'left-[8%] top-[24%] hidden h-5 w-5 text-cream/15 sm:block', duration: '20s', delay: '-14s' },
]

export default function App() {
  const { rsvps, loading, error, stats, myRsvp, submitRsvp, isDemo } = useRsvps()
  return (
    <div className="min-h-dvh bg-night text-cream">
      <Nav />

      <main>
        <Hero />

        <EventDetails />

        <section
          id="rsvp"
          className="relative isolate scroll-mt-16 border-y border-cream/[0.06] bg-night-2/50 py-16 sm:py-24 lg:py-32"
        >
          <Ambient items={LETTERS} motion="rise" />
          <SectionThread />
          <div className="page-container grid gap-8 sm:gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
            <Reveal className="space-y-6 sm:space-y-10 lg:sticky lg:top-28 lg:self-start">
              <SectionHeading kicker="RSVP" title="Will you join us?">
                It takes less than a minute. You can come back and change your answer anytime from
                this device.
              </SectionHeading>
              <div className="space-y-3">
                <StatsBar stats={stats} />
                <p className="text-xs text-mist/70">Responses update live as guests reply.</p>
              </div>
            </Reveal>

            <Reveal delay={100}>
              <RsvpForm
                key={myRsvp?.id ?? 'new'}
                myRsvp={myRsvp}
                rsvps={rsvps}
                onSubmit={submitRsvp}
              />
            </Reveal>
          </div>
        </section>

        <GuestWall rsvps={rsvps} loading={loading} error={error} isDemo={isDemo} />
      </main>

      <Footer />
      <MobileBar />
    </div>
  )
}

import { CalendarPlus, MapPinned, Navigation } from 'lucide-react'
import { useEvent } from '../hooks/useEventSettings'
import { buildGoogleCalendarUrl } from '../lib/event'
import { CornerAccents } from './ui'

export default function VenueCard() {
  const { event } = useEvent()
  const { venue } = event

  return (
    <div className="relative overflow-hidden rounded-3xl border border-cream/10 bg-night-2/60 p-5 sm:p-8">
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-gold/[0.07] blur-3xl"
        aria-hidden="true"
      />
      <CornerAccents />

      <div className="relative flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gold/10 text-gold ring-1 ring-gold/25">
            <MapPinned className="h-5 w-5" strokeWidth={1.75} />
          </span>
          <div className="min-w-0">
            <p className="label">Venue</p>
            <h3 className="mt-1.5 font-display text-3xl font-medium leading-tight text-cream">
              {venue.name}
            </h3>
            <p className="mt-1 text-sm text-mist">{venue.address}</p>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          {venue.mapsUrl ? (
            <a href={venue.mapsUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
              <Navigation className="h-4 w-4 text-gold" />
              Open in Maps
            </a>
          ) : null}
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
      </div>
    </div>
  )
}

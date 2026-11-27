import { useScrollPast } from '../hooks/useScrollPast'
import ShareButton from './ShareButton'

export default function MobileBar() {
  const visible = useScrollPast(560)

  return (
    <div
      className={`safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-cream/[0.08] bg-night/95 px-4 pt-3 transition duration-300 ease-out lg:hidden ${
        visible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-full opacity-0'
      }`}
    >
      <div className="mx-auto flex max-w-md gap-3">
        <a href="#rsvp" className="btn btn-primary h-12 flex-1">
          RSVP now
        </a>
        <ShareButton compact />
      </div>
    </div>
  )
}

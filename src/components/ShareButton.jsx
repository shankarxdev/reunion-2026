import { MessageCircleHeart } from 'lucide-react'
import { useEvent } from '../hooks/useEventSettings'
import { buildWhatsAppShareUrl } from '../lib/event'

export default function ShareButton({ compact = false, className = '' }) {
  const { event } = useEvent()

  const openShare = (e) => {
    e.preventDefault()
    window.open(buildWhatsAppShareUrl(event), '_blank', 'noopener,noreferrer')
  }

  return (
    <a
      href="#share"
      onClick={openShare}
      aria-label="Share invite on WhatsApp"
      className={`btn btn-ghost ${compact ? 'h-12 w-12 shrink-0 p-0' : ''} ${className}`}
    >
      <MessageCircleHeart className="h-4 w-4 text-[#25D366]" strokeWidth={2} />
      {!compact && 'Share on WhatsApp'}
    </a>
  )
}

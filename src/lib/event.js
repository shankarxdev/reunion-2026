/** Default event copy — overridden at runtime from `event_settings` when present */

export const DEFAULT_EVENT = {
  hosts: 'Sristhi & Shankar',
  title: 'Back in Kolkata · Reunion Night',
  dateLabel: 'Friday, December 4, 2026',
  timeLabel: '5:00 PM onwards',
  /** IST = UTC+5:30 → 5:00 PM IST = 11:30 UTC */
  startIso: '2026-12-04T11:30:00.000Z',
  endIso: '2026-12-05T02:30:00.000Z',
  dressCode: 'Smart Casual / Party',
  city: 'Kolkata, West Bengal',
  venue: {
    name: 'Venue to be announced',
    address: 'Kolkata, West Bengal',
    mapsUrl: '',
  },
}

export const STATUS_OPTIONS = [
  { id: 'yes', label: 'Count me in' },
  { id: 'maybe', label: 'Trying my best' },
  { id: 'no', label: "Can't make it" },
]

export const DRINK_OPTIONS = ['Whiskey', 'Cocktails', 'Beer', 'Non-Alcoholic', 'Just for the Food']

export const LOCAL_RSVP_KEY = 'kolkata-reunion-rsvp-id'

/** Always 5:00 PM IST → 11:30 UTC on the given calendar day (YYYY-MM-DD). */
export const FIXED_TIME_LABEL = '5:00 PM onwards'

export function isoToDateInput(iso) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(iso))
}

export function dateInputToStartIso(dateStr) {
  // 5:00 PM IST on that date
  return `${dateStr}T11:30:00.000Z`
}

export function dateInputToEndIso(dateStr) {
  // Silent calendar end: 11:00 PM IST same day
  return `${dateStr}T17:30:00.000Z`
}

export function formatDateLabel(dateStr) {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(dateInputToStartIso(dateStr)))
}

export function rowToEvent(row) {
  if (!row) return null
  const startIso = row.start_iso || DEFAULT_EVENT.startIso
  const dateStr = isoToDateInput(startIso)
  return {
    hosts: row.hosts || DEFAULT_EVENT.hosts,
    title: row.title || DEFAULT_EVENT.title,
    dateLabel: row.date_label || formatDateLabel(dateStr),
    timeLabel: FIXED_TIME_LABEL,
    startIso,
    endIso: row.end_iso || dateInputToEndIso(dateStr),
    dressCode: row.dress_code || DEFAULT_EVENT.dressCode,
    city: row.city || DEFAULT_EVENT.city,
    venue: {
      name: row.venue_name || DEFAULT_EVENT.venue.name,
      address: row.venue_address || DEFAULT_EVENT.venue.address,
      mapsUrl: String(row.maps_url || '').trim(),
    },
  }
}

export function eventToRow(event) {
  const dateStr = isoToDateInput(event.startIso)
  return {
    id: 1,
    title: event.title,
    hosts: event.hosts,
    date_label: formatDateLabel(dateStr),
    time_label: FIXED_TIME_LABEL,
    start_iso: dateInputToStartIso(dateStr),
    end_iso: dateInputToEndIso(dateStr),
    dress_code: event.dressCode,
    city: event.city,
    venue_name: event.venue.name,
    venue_address: event.venue.address,
    maps_url: String(event.venue.mapsUrl || '').trim(),
    updated_at: new Date().toISOString(),
  }
}

export function splitTitle(title) {
  const parts = String(title || '')
    .split(/\s*·\s*/)
    .map((p) => p.trim())
    .filter(Boolean)
  if (parts.length >= 2) {
    return { main: parts[0], sub: parts.slice(1).join(' · ') }
  }
  return { main: title || DEFAULT_EVENT.title, sub: '' }
}

export function buildGoogleCalendarUrl(event = DEFAULT_EVENT) {
  const venue = event.venue || DEFAULT_EVENT.venue
  const format = (iso) => iso.replace(/[-:]/g, '').replace(/\.\d{3}/, '')

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${format(event.startIso)}/${format(event.endIso)}`,
    details: `Hosted by ${event.hosts}.\n\nDress: ${event.dressCode}`,
    location: `${venue.name}, ${venue.address}`,
  })

  return `https://calendar.google.com/calendar/render?${params.toString()}`
}

export function buildWhatsAppShareUrl(event = DEFAULT_EVENT, pageUrl = '') {
  const inviteUrl =
    pageUrl ||
    (typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : '')

  const lines = [
    "You're invited.",
    '',
    `*${event.title}*`,
    `Hosted by ${event.hosts}`,
    '',
    `Date: ${event.dateLabel}`,
    `Time: ${event.timeLabel}`,
    `City: ${event.city}`,
    `Venue: ${event.venue.name}`,
    '',
    'Please RSVP here:',
    inviteUrl,
  ]

  return `https://api.whatsapp.com/send?text=${encodeURIComponent(lines.join('\n'))}`
}

export function headcountFor(rsvp) {
  if (rsvp.status === 'no') return 0
  return 1 + (rsvp.guests_count || 0)
}

/**
 * Display-safe person name: letters + spaces only.
 * Strips commas, colons, digits, and other punctuation; collapses whitespace.
 */
export function sanitizePersonName(value) {
  return String(value || '')
    .replace(/[^\p{L}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Match key: letters only, lowercased — ignores spaces/punctuation differences. */
export function normalizePersonName(value) {
  return sanitizePersonName(value).replace(/\s+/g, '').toLocaleLowerCase()
}

/** Normalize email for duplicate checks (trim + lowercase). */
export function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase()
}

/** Find an RSVP with the same email (optional exclude id for edits). */
export function findRsvpByEmail(rsvps, email, { excludeId } = {}) {
  const key = normalizeEmail(email)
  if (!key) return null
  return (
    (rsvps || []).find(
      (r) => r.id !== excludeId && normalizeEmail(r.email) === key,
    ) || null
  )
}

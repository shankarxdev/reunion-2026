/** Server-side event defaults + loader from Supabase */

export const DEFAULT_EVENT = {
  hosts: 'Sristhi & Shankar',
  title: 'Back in Kolkata · Reunion Night',
  dateLabel: 'Friday, December 4, 2026',
  timeLabel: '5:00 PM onwards',
  startIso: process.env.EVENT_START_ISO || '2026-12-04T11:30:00.000Z',
  endIso: '2026-12-05T02:30:00.000Z',
  dressCode: 'Smart Casual / Party',
  city: 'Kolkata, West Bengal',
  venueName: 'Venue to be announced',
  mapsUrl: '',
}

export const STATUS_LABEL = {
  yes: 'Count me in',
  maybe: 'Trying my best',
  no: "Can't make it",
}

export function rowToEvent(row) {
  if (!row) return { ...DEFAULT_EVENT }
  return {
    hosts: row.hosts || DEFAULT_EVENT.hosts,
    title: row.title || DEFAULT_EVENT.title,
    dateLabel: row.date_label || DEFAULT_EVENT.dateLabel,
    timeLabel: row.time_label || DEFAULT_EVENT.timeLabel,
    startIso: row.start_iso || DEFAULT_EVENT.startIso,
    endIso: row.end_iso || DEFAULT_EVENT.endIso,
    dressCode: row.dress_code || DEFAULT_EVENT.dressCode,
    city: row.city || DEFAULT_EVENT.city,
    venueName: row.venue_name || DEFAULT_EVENT.venueName,
    mapsUrl: String(row.maps_url || '').trim(),
  }
}

export async function getEventSettings(supabase) {
  try {
    const { data, error } = await supabase.from('event_settings').select('*').eq('id', 1).maybeSingle()
    if (error || !data) return { ...DEFAULT_EVENT }
    return rowToEvent(data)
  } catch {
    return { ...DEFAULT_EVENT }
  }
}

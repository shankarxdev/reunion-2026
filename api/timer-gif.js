import {
  DISPLAY_HEIGHT,
  DISPLAY_WIDTH,
  encodeCountdownGif,
  GIF_HEIGHT,
  GIF_WIDTH,
} from './_lib/countdown-gif.js'
import { getSupabaseAdmin } from './_lib/supabase.js'

export const config = {
  api: {
    bodyParser: false,
  },
  maxDuration: 15,
}

const NO_CACHE = {
  'Content-Type': 'image/gif',
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
  'Content-Disposition': 'inline; filename="timer.gif"',
  'X-Countdown-Width': String(GIF_WIDTH),
  'X-Countdown-Height': String(GIF_HEIGHT),
  'X-Countdown-Display-Width': String(DISPLAY_WIDTH),
  'X-Countdown-Display-Height': String(DISPLAY_HEIGHT),
}

/**
 * Load start_iso for event_settings.id (default 1).
 * Returns Unix ms, or null if missing / invalid.
 */
async function resolveTargetMs(id) {
  const supabase = getSupabaseAdmin()
  const { data, error } = await supabase
    .from('event_settings')
    .select('start_iso')
    .eq('id', id)
    .maybeSingle()

  if (error) throw error
  if (!data?.start_iso) return null
  const ms = new Date(data.start_iso).getTime()
  return Number.isFinite(ms) ? ms : null
}

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405
    res.setHeader('Allow', 'GET, HEAD')
    res.end('Method not allowed')
    return
  }

  const rawId = req.query?.id
  const id = Number.parseInt(Array.isArray(rawId) ? rawId[0] : rawId || '1', 10)

  // Missing record / Supabase error / invalid id → expired (EXPIRED frames)
  let targetMs = 0
  if (Number.isFinite(id) && id > 0) {
    try {
      const ms = await resolveTargetMs(id)
      if (ms != null) targetMs = ms
    } catch {
      targetMs = 0
    }
  }

  const bytes = encodeCountdownGif(targetMs, Date.now())

  for (const [key, value] of Object.entries(NO_CACHE)) {
    res.setHeader(key, value)
  }
  res.statusCode = 200
  if (req.method === 'HEAD') {
    res.end()
    return
  }
  res.end(Buffer.from(bytes))
}

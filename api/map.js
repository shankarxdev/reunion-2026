import { getEventSettings } from './_lib/event.js'
import { siteUrl } from './_lib/http.js'
import { getSupabaseAdmin } from './_lib/supabase.js'

export const config = {
  api: {
    bodyParser: false,
  },
  maxDuration: 10,
}

function isHttpUrl(value) {
  try {
    const u = new URL(value)
    return u.protocol === 'http:' || u.protocol === 'https:'
  } catch {
    return false
  }
}

/**
 * Stable map link for emails: always redirects to the latest Maps URL
 * from event settings. Falls back to the site details section when unset.
 */
export default async function handler(req, res) {
  const fallback = `${siteUrl(req)}/#details`
  let destination = fallback

  try {
    const supabase = getSupabaseAdmin()
    const event = await getEventSettings(supabase)
    const mapsUrl = String(event.mapsUrl || '').trim()
    if (mapsUrl && isHttpUrl(mapsUrl)) destination = mapsUrl
  } catch {
    // keep fallback
  }

  res.statusCode = 302
  res.setHeader('Location', destination)
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate')
  res.setHeader('Pragma', 'no-cache')
  res.setHeader('Expires', '0')
  res.end()
}

import { getEventSettings } from './_lib/event.js'
import { getSupabaseAdmin } from './_lib/supabase.js'
import { buildReminderEmail, logEmail, sendMail } from './_lib/mail.js'
import { readJson, requireAdmin, sendJson, siteUrl } from './_lib/http.js'

function daysUntilEvent(startIso, now = new Date()) {
  const start = new Date(startIso)
  const startDay = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate())
  const nowDay = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  return Math.max(1, Math.round((startDay - nowDay) / 86400000))
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' })
  if (!requireAdmin(req)) return sendJson(res, 401, { error: 'Unauthorized' })

  try {
    const body = await readJson(req)
    const rsvpId = body.rsvp_id
    if (!rsvpId) return sendJson(res, 400, { error: 'rsvp_id is required' })

    const supabase = getSupabaseAdmin()
    const event = await getEventSettings(supabase)
    const { data: rsvp, error } = await supabase.from('rsvps').select('*').eq('id', rsvpId).single()
    if (error || !rsvp) return sendJson(res, 404, { error: 'Guest not found' })
    if (!rsvp.email) return sendJson(res, 400, { error: 'Guest has no email' })

    const daysLeft = daysUntilEvent(event.startIso)
    const inviteUrl = siteUrl(req)
    const { subject, html, text } = buildReminderEmail(rsvp, daysLeft, inviteUrl, event)

    try {
      await sendMail({ to: rsvp.email, subject, html, text, event })
      await logEmail(supabase, {
        rsvp_id: rsvp.id,
        to_email: rsvp.email,
        kind: 'reminder',
        subject,
        status: 'sent',
      })
      return sendJson(res, 200, { ok: true })
    } catch (err) {
      await logEmail(supabase, {
        rsvp_id: rsvp.id,
        to_email: rsvp.email,
        kind: 'reminder',
        subject,
        status: 'failed',
        error: err.message,
      })
      return sendJson(res, 500, { error: err.message || 'Reminder failed' })
    }
  } catch (err) {
    return sendJson(res, 500, { error: err.message || 'Unexpected error' })
  }
}

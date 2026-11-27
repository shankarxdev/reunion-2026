import { getEventSettings } from './_lib/event.js'
import { getSupabaseAdmin } from './_lib/supabase.js'
import { buildInviteEmail, logEmail, sendMail } from './_lib/mail.js'
import { readJson, sendJson, siteUrl } from './_lib/http.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' })

  try {
    const body = await readJson(req)
    const email = String(body.email || '').trim().toLowerCase()
    const name = String(body.name || '').trim()
    const status = body.status || 'yes'
    const guest_name = body.guest_name || null
    const rsvp_id = body.rsvp_id || null

    if (!email || !name) return sendJson(res, 400, { error: 'name and email are required' })

    const supabase = getSupabaseAdmin()
    const event = await getEventSettings(supabase)
    const inviteUrl = siteUrl(req)
    const { subject, html, text } = buildInviteEmail(
      { name, status, guest_name, email },
      inviteUrl,
      event,
    )

    try {
      await sendMail({ to: email, subject, html, text, event })
      if (rsvp_id) {
        await supabase
          .from('rsvps')
          .update({ invite_sent_at: new Date().toISOString() })
          .eq('id', rsvp_id)
      }
      await logEmail(supabase, {
        rsvp_id,
        to_email: email,
        kind: 'invite',
        subject,
        status: 'sent',
      })
      return sendJson(res, 200, { ok: true })
    } catch (err) {
      await logEmail(supabase, {
        rsvp_id,
        to_email: email,
        kind: 'invite',
        subject,
        status: 'failed',
        error: err.message,
      })
      return sendJson(res, 500, { error: err.message || 'Failed to send invite email' })
    }
  } catch (err) {
    return sendJson(res, 500, { error: err.message || 'Unexpected error' })
  }
}

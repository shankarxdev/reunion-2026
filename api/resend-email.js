import { getEventSettings } from './_lib/event.js'
import { getSupabaseAdmin } from './_lib/supabase.js'
import {
  buildCustomEmail,
  buildInviteEmail,
  buildReminderEmail,
  logEmail,
  sendMail,
} from './_lib/mail.js'
import { readJson, requireAdmin, sendJson, siteUrl } from './_lib/http.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' })
  if (!requireAdmin(req)) return sendJson(res, 401, { error: 'Unauthorized' })

  try {
    const body = await readJson(req)
    const logId = body.log_id
    if (!logId) return sendJson(res, 400, { error: 'log_id is required' })

    const supabase = getSupabaseAdmin()
    const event = await getEventSettings(supabase)
    const { data: log, error: logErr } = await supabase
      .from('email_logs')
      .select('*')
      .eq('id', logId)
      .single()

    if (logErr || !log) return sendJson(res, 404, { error: 'Email log not found' })

    let rsvp = null
    if (log.rsvp_id) {
      const { data } = await supabase.from('rsvps').select('*').eq('id', log.rsvp_id).maybeSingle()
      rsvp = data
    }

    const inviteUrl = siteUrl(req)
    const to = log.to_email
    let payload

    if (log.kind === 'invite') {
      if (!rsvp) return sendJson(res, 400, { error: 'RSVP missing for invite resend' })
      payload = buildInviteEmail(rsvp, inviteUrl, event)
    } else if (log.kind === 'reminder' || log.kind === 'reminder_1d' || log.kind === 'reminder_2d') {
      if (!rsvp) return sendJson(res, 400, { error: 'RSVP missing for reminder resend' })
      const days = log.kind === 'reminder_2d' ? 2 : 1
      payload = buildReminderEmail(rsvp, days, inviteUrl, event)
    } else {
      payload = buildCustomEmail({
        subject: log.subject,
        body: log.body || log.subject,
        inviteUrl,
        event,
      })
    }

    try {
      await sendMail({ to, subject: payload.subject, html: payload.html, text: payload.text, event })
      await logEmail(supabase, {
        rsvp_id: log.rsvp_id,
        to_email: to,
        kind: log.kind,
        subject: payload.subject,
        body: log.body || null,
        status: 'sent',
      })
      return sendJson(res, 200, { ok: true })
    } catch (err) {
      await logEmail(supabase, {
        rsvp_id: log.rsvp_id,
        to_email: to,
        kind: log.kind,
        subject: payload.subject,
        body: log.body || null,
        status: 'failed',
        error: err.message,
      })
      return sendJson(res, 500, { error: err.message || 'Resend failed' })
    }
  } catch (err) {
    return sendJson(res, 500, { error: err.message || 'Unexpected error' })
  }
}

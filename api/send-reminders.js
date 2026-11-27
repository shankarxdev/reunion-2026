import { getEventSettings } from './_lib/event.js'
import { getSupabaseAdmin } from './_lib/supabase.js'
import { buildReminderEmail, logEmail, sendMail } from './_lib/mail.js'
import { readJson, requireAdmin, sendJson, siteUrl } from './_lib/http.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' })
  if (!requireAdmin(req)) return sendJson(res, 401, { error: 'Unauthorized' })

  try {
    const body = await readJson(req)
    const daysLeft = Number(body.days)
    if (daysLeft !== 1 && daysLeft !== 2) {
      return sendJson(res, 400, { error: 'days must be 1 or 2' })
    }

    const kind = daysLeft === 2 ? 'reminder_2d' : 'reminder_1d'
    const flagCol = daysLeft === 2 ? 'reminder_2d_sent_at' : 'reminder_1d_sent_at'
    const supabase = getSupabaseAdmin()
    const event = await getEventSettings(supabase)
    const inviteUrl = siteUrl(req)

    const { data: rows, error } = await supabase
      .from('rsvps')
      .select('id, name, email, status, guest_name')
      .in('status', ['yes', 'maybe'])
      .not('email', 'is', null)

    if (error) return sendJson(res, 500, { error: error.message })

    const results = []
    for (const rsvp of rows || []) {
      if (!rsvp.email) continue
      const { subject, html, text } = buildReminderEmail(rsvp, daysLeft, inviteUrl, event)
      try {
        await sendMail({ to: rsvp.email, subject, html, text, event })
        await supabase
          .from('rsvps')
          .update({ [flagCol]: new Date().toISOString() })
          .eq('id', rsvp.id)
        await logEmail(supabase, {
          rsvp_id: rsvp.id,
          to_email: rsvp.email,
          kind,
          subject,
          status: 'sent',
        })
        results.push({ id: rsvp.id, email: rsvp.email, status: 'sent' })
      } catch (err) {
        await logEmail(supabase, {
          rsvp_id: rsvp.id,
          to_email: rsvp.email,
          kind,
          subject,
          status: 'failed',
          error: err.message,
        })
        results.push({ id: rsvp.id, email: rsvp.email, status: 'failed', error: err.message })
      }
    }

    return sendJson(res, 200, {
      ok: true,
      daysLeft,
      kind,
      attempted: results.length,
      sent: results.filter((r) => r.status === 'sent').length,
      failed: results.filter((r) => r.status === 'failed').length,
      results,
    })
  } catch (err) {
    return sendJson(res, 500, { error: err.message || 'Unexpected error' })
  }
}

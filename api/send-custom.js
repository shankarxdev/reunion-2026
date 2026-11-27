import { getEventSettings } from './_lib/event.js'
import { getSupabaseAdmin } from './_lib/supabase.js'
import { buildCustomEmail, logEmail, sendMail } from './_lib/mail.js'
import { readJson, requireAdmin, sendJson, siteUrl } from './_lib/http.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' })
  if (!requireAdmin(req)) return sendJson(res, 401, { error: 'Unauthorized' })

  try {
    const body = await readJson(req)
    const subject = String(body.subject || '').trim()
    const message = String(body.message || '').trim()
    const audience = body.audience || 'attending'
    const rsvpId = body.rsvp_id || null

    if (!subject || !message) {
      return sendJson(res, 400, { error: 'subject and message are required' })
    }

    const supabase = getSupabaseAdmin()
    const event = await getEventSettings(supabase)
    let query = supabase
      .from('rsvps')
      .select('id, name, email, status, guest_name')
      .not('email', 'is', null)

    if (rsvpId) query = query.eq('id', rsvpId)
    else if (audience === 'going') query = query.eq('status', 'yes')
    else if (audience === 'maybe') query = query.eq('status', 'maybe')
    else if (audience === 'attending') query = query.in('status', ['yes', 'maybe'])
    else if (audience === 'all') {
      /* everyone with email */
    } else {
      return sendJson(res, 400, { error: 'Invalid audience' })
    }

    const { data: rows, error } = await query
    if (error) return sendJson(res, 500, { error: error.message })

    const inviteUrl = siteUrl(req)
    const { subject: finalSubject, html, text } = buildCustomEmail({
      subject,
      body: message,
      inviteUrl,
      event,
    })

    const results = []
    for (const rsvp of rows || []) {
      if (!rsvp.email) continue
      try {
        await sendMail({ to: rsvp.email, subject: finalSubject, html, text, event })
        await logEmail(supabase, {
          rsvp_id: rsvp.id,
          to_email: rsvp.email,
          kind: 'custom',
          subject: finalSubject,
          body: message,
          status: 'sent',
        })
        results.push({ id: rsvp.id, email: rsvp.email, status: 'sent' })
      } catch (err) {
        await logEmail(supabase, {
          rsvp_id: rsvp.id,
          to_email: rsvp.email,
          kind: 'custom',
          subject: finalSubject,
          body: message,
          status: 'failed',
          error: err.message,
        })
        results.push({ id: rsvp.id, email: rsvp.email, status: 'failed', error: err.message })
      }
    }

    return sendJson(res, 200, {
      ok: true,
      attempted: results.length,
      sent: results.filter((r) => r.status === 'sent').length,
      failed: results.filter((r) => r.status === 'failed').length,
      results,
    })
  } catch (err) {
    return sendJson(res, 500, { error: err.message || 'Unexpected error' })
  }
}

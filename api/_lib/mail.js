import nodemailer from 'nodemailer'
import { DEFAULT_EVENT, STATUS_LABEL } from './event.js'
import { DISPLAY_HEIGHT, DISPLAY_WIDTH } from './countdown-gif.js'

function transporter() {
  const user = process.env.GMAIL_USER
  const pass = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '')
  if (!user || !pass) {
    throw new Error('Missing GMAIL_USER or GMAIL_APP_PASSWORD')
  }
  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user, pass },
  })
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function firstName(name) {
  return String(name || '').trim().split(/\s+/)[0] || 'friend'
}

function dateParts(event) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    })
      .formatToParts(new Date(event.startIso))
      .map(({ type, value }) => [type, value]),
  )
  return parts
}

function countdownParts(event, now = Date.now()) {
  const target = new Date(event.startIso).getTime()
  const diff = Math.max(0, target - now)
  const totalSec = Math.floor(diff / 1000)
  return {
    days: Math.floor(totalSec / 86400),
    hours: Math.floor((totalSec % 86400) / 3600),
    minutes: Math.floor((totalSec % 3600) / 60),
    seconds: totalSec % 60,
    done: diff === 0,
  }
}

function pad2(n) {
  return String(n).padStart(2, '0')
}

/**
 * Site-style gold divider (matches Ornament / SectionThread fade):
 * transparent → gold → transparent, centered.
 */
function goldDivider({ width = 112, padTop = 0, padBottom = 0 } = {}) {
  return `
    <div style="padding:${padTop}px 0 ${padBottom}px;text-align:center;line-height:0;font-size:0">
      <!--[if mso]>
      <table role="presentation" align="center" cellspacing="0" cellpadding="0" border="0" style="margin:0 auto"><tr>
        <td style="width:${width}px;height:1px;background:#D6AE62;font-size:0;line-height:0">&nbsp;</td>
      </tr></table>
      <![endif]-->
      <!--[if !mso]><!-- -->
      <div style="display:inline-block;width:${width}px;max-width:70%;height:1px;background:linear-gradient(90deg,transparent,#D6AE62,transparent);background-color:#D6AE62;font-size:0;line-height:0">&nbsp;</div>
      <!--<![endif]-->
    </div>`
}

/** Gold hairline across a card top — mirrors the timer GIF top edge. */
function goldHairline() {
  return `<div style="height:1px;line-height:0;font-size:0;background:linear-gradient(90deg,transparent 4%,#D6AE62 28%,#D6AE62 72%,transparent 96%);background-color:#D6AE62">&nbsp;</div>`
}

/** Public site origin for email assets (never use SSO-protected deploy URLs). */
function publicOrigin() {
  const env = process.env.SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || ''
  if (env) {
    return env.startsWith('http') ? env.replace(/\/$/, '') : `https://${env.replace(/\/$/, '')}`
  }
  return 'https://reunion-srishan.vercel.app'
}

/**
 * Hosts portrait seal — mirrors the site hero lockup.
 * Uses an opaque night-backed PNG so Gmail/Outlook don't fray transparency.
 */
function hostsSeal(event) {
  const src = `${publicOrigin()}/hosts-circle-mail.png?v=1`
  const size = 112
  return `
    <div style="text-align:center;line-height:0;font-size:0">
      <img
        src="${escapeHtml(src)}"
        width="${size}"
        height="${size}"
        alt="${escapeHtml(event.hosts)}"
        style="display:block;margin:0 auto;width:${size}px;height:${size}px;border:0;outline:none;border-radius:50%"
      />
    </div>
    <p style="margin:14px 0 0;text-align:center;font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.15;font-style:italic;font-weight:500;color:#F2EAD8;letter-spacing:0.02em">${escapeHtml(event.hosts)}</p>
    ${goldDivider({ width: 56, padTop: 12, padBottom: 2 })}`
}

/** Animated GIF countdown — mirrors the site’s 4-unit display. */
function countdownBlock(event) {
  const parts = countdownParts(event)
  const origin = publicOrigin()
  const timerSrc = `${origin}/timer.gif?id=1&v=5`

  if (parts.done) {
    return `
      <tr>
        <td align="center" style="padding:10px 14px 4px">
          <div style="background:#141A2A;border:1px solid rgba(214,174,98,0.28);border-radius:20px;overflow:hidden">
            ${goldHairline()}
            <div style="padding:16px 12px;text-align:center">
              <p style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:22px;font-style:italic;color:#D6AE62;text-align:center">It's tonight</p>
              <p style="margin:6px 0 0;font-family:Manrope,Helvetica,Arial,sans-serif;font-size:12px;color:#A6A091;text-align:center">See you on the dance floor.</p>
            </div>
          </div>
        </td>
      </tr>`
  }

  const img = timerSrc
    ? `<img src="${escapeHtml(timerSrc)}" width="${DISPLAY_WIDTH}" height="${DISPLAY_HEIGHT}" alt="Countdown ${pad2(parts.days)}d ${pad2(parts.hours)}h ${pad2(parts.minutes)}m ${pad2(parts.seconds)}s" style="display:block;margin:0 auto;width:100%;max-width:${DISPLAY_WIDTH}px;height:auto;border:0;outline:none;border-radius:20px" />`
    : `<p style="margin:0;text-align:center;font-family:Georgia,'Times New Roman',serif;font-size:28px;color:#F2EAD8">${pad2(parts.days)}:${pad2(parts.hours)}:${pad2(parts.minutes)}:${pad2(parts.seconds)}</p>`

  return `
    <tr>
      <td align="center" style="padding:10px 14px 2px">
        ${img}
      </td>
    </tr>`
}

/** One fact cell — gold label + cream serif value (matches invite details screenshot). */
function detailItem(label, value) {
  return `
    <div style="box-sizing:border-box;width:50%;padding:14px 16px">
      <p style="margin:0;font-family:Manrope,Helvetica,Arial,sans-serif;font-size:9px;letter-spacing:0.22em;text-transform:uppercase;color:#D6AE62;font-weight:700">${escapeHtml(label)}</p>
      <p style="margin:6px 0 0;font-family:Georgia,'Times New Roman',serif;font-size:16px;line-height:1.3;font-weight:500;color:#F2EAD8">${escapeHtml(value)}</p>
    </div>`
}

/** Outlook-safe table row — horizontal rules only, no vertical column dividers. */
function detailPairMso(left, right) {
  return `
    <tr>
      <td width="50%" valign="top" style="padding:14px 16px;border-top:1px solid rgba(242,234,216,0.10)">
        <p style="margin:0;font-family:Manrope,Helvetica,Arial,sans-serif;font-size:9px;letter-spacing:0.22em;text-transform:uppercase;color:#D6AE62;font-weight:700">${escapeHtml(left.label)}</p>
        <p style="margin:6px 0 0;font-family:Georgia,'Times New Roman',serif;font-size:16px;line-height:1.3;font-weight:500;color:#F2EAD8">${escapeHtml(left.value)}</p>
      </td>
      <td width="50%" valign="top" style="padding:14px 16px;border-top:1px solid rgba(242,234,216,0.10)">
        ${
          right
            ? `<p style="margin:0;font-family:Manrope,Helvetica,Arial,sans-serif;font-size:9px;letter-spacing:0.22em;text-transform:uppercase;color:#D6AE62;font-weight:700">${escapeHtml(right.label)}</p>
        <p style="margin:6px 0 0;font-family:Georgia,'Times New Roman',serif;font-size:16px;line-height:1.3;font-weight:500;color:#F2EAD8">${escapeHtml(right.value)}</p>`
            : '&nbsp;'
        }
      </td>
    </tr>`
}

/**
 * Date + details card.
 * Date: plain centered blocks. Facts: 2-col rows with horizontal rules only
 * (no vertical dividers — matches the invite details screenshot).
 */
function detailsCard(date, pairs) {
  const weekday = escapeHtml(date.weekday || '')
  const day = escapeHtml(String(date.day || '').trim())
  const monthYear = `${escapeHtml(date.month || '')}&nbsp;${escapeHtml(date.year || '')}`

  const flexRows = pairs
    .map(
      ([left, right]) => `
          <div style="display:flex;width:100%;border-top:1px solid rgba(242,234,216,0.10)">
            ${detailItem(left.label, left.value)}
            ${
              right
                ? detailItem(right.label, right.value)
                : `<div style="box-sizing:border-box;width:50%;padding:14px 16px">&nbsp;</div>`
            }
          </div>`,
    )
    .join('')

  const msoRows = pairs.map(([left, right]) => detailPairMso(left, right)).join('')

  return `
    <tr>
      <td style="padding:10px 14px 18px">
        <div style="background:#141A2A;border:1px solid rgba(242,234,216,0.10);border-radius:16px;overflow:hidden">
          ${goldHairline()}
          <div style="padding:18px 12px 14px;text-align:center">
            <p style="margin:0;text-align:center;font-family:Manrope,Helvetica,Arial,sans-serif;font-size:10px;letter-spacing:0.28em;padding-left:0.28em;text-transform:uppercase;color:#D6AE62;font-weight:700">${weekday}</p>
            <p style="margin:6px 0 0;text-align:center;font-family:Georgia,'Times New Roman',serif;font-size:64px;line-height:0.9;font-weight:500;color:#F2EAD8">${day}</p>
            <p style="margin:6px 0 0;text-align:center;font-family:Georgia,'Times New Roman',serif;font-size:20px;line-height:1.2;font-style:italic;color:#F2EAD8">${monthYear}</p>
          </div>
          <!--[if mso]>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
            ${msoRows}
          </table>
          <![endif]-->
          <!--[if !mso]><!-- -->
          <div style="width:100%">
            ${flexRows}
          </div>
          <!--<![endif]-->
        </div>
      </td>
    </tr>`
}

function shell(event, { preheader, eyebrow, headline, intro, detailPairs }) {
  const date = dateParts(event)

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="color-scheme" content="light only" />
  <meta name="supported-color-schemes" content="light only" />
  <title>${escapeHtml(event.title)}</title>
  <!--[if mso]><style>body,table,td{background:#ffffff !important;}</style><![endif]-->
</head>
<body style="margin:0;padding:0;background:transparent;background-color:transparent;font-family:Manrope,Helvetica,Arial,sans-serif;-webkit-text-size-adjust:100%">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${escapeHtml(preheader)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:transparent;background-color:transparent">
    <tr>
      <td align="center" style="padding:20px 12px 28px;background:transparent">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:transparent">
          <tr>
            <td style="background:#0E1320;border-radius:22px;overflow:hidden;border:1px solid rgba(14,19,32,0.08);box-shadow:0 14px 36px rgba(14,19,32,0.14)">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td align="center" style="padding:28px 22px 10px;text-align:center">
                    ${hostsSeal(event)}
                    <p style="margin:18px 0 0;text-align:center;font-family:Manrope,Helvetica,Arial,sans-serif;font-size:10px;letter-spacing:0.28em;text-transform:uppercase;color:#D6AE62;font-weight:700">${escapeHtml(eyebrow)}</p>
                    <h1 style="margin:10px 0 0;text-align:center;font-family:Georgia,'Times New Roman',serif;font-size:28px;line-height:1.15;font-weight:500;color:#F2EAD8">${escapeHtml(headline)}</h1>
                    <p style="margin:10px auto 0;max-width:360px;text-align:center;font-family:Georgia,'Times New Roman',serif;font-size:14px;font-style:italic;line-height:1.5;color:#A6A091">${escapeHtml(intro)}</p>
                  </td>
                </tr>

                ${countdownBlock(event)}

                ${detailsCard(date, detailPairs)}

                ${mapsCta()}

                <tr>
                  <td align="center" style="padding:0 20px 18px;text-align:center;font-family:Manrope,Helvetica,Arial,sans-serif;font-size:11px;line-height:1.5;color:#A6A091">
                    ${escapeHtml(event.city)}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:14px 12px 0;text-align:center;font-family:Manrope,Helvetica,Arial,sans-serif;font-size:10px;line-height:1.5;color:#8A8172;background:transparent">
              You’re receiving this because you RSVP’d to ${escapeHtml(event.title)}.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

/**
 * Open Map button — always uses the stable /map redirect so venue changes
 * in admin update every past email without resending.
 */
function mapsCta() {
  const url = `${publicOrigin()}/map`
  return `
    <tr>
      <td align="center" style="padding:0 20px 14px;text-align:center">
        <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px 22px;border-radius:999px;border:1px solid rgba(214,174,98,0.35);background:rgba(214,174,98,0.10);font-family:Manrope,Helvetica,Arial,sans-serif;font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;text-decoration:none;color:#D6AE62">
          Open Map
        </a>
      </td>
    </tr>`
}

function detailPairsFor(event, rsvp) {
  const city = (event.city || '').split(',')[0]
  return [
    [
      { label: 'Time', value: event.timeLabel },
      { label: 'Dress', value: event.dressCode },
    ],
    [
      { label: 'City', value: city },
      { label: 'Your RSVP', value: STATUS_LABEL[rsvp.status] || rsvp.status },
    ],
    [
      rsvp.guest_name
        ? { label: 'Coming with', value: rsvp.guest_name }
        : { label: 'Venue', value: event.venueName },
      rsvp.guest_name ? { label: 'Venue', value: event.venueName } : null,
    ],
  ]
}

function plainText(event, { headline, intro, rsvp, inviteUrl }) {
  const c = countdownParts(event)
  const lines = [
    event.hosts,
    headline,
    '',
    intro,
    '',
    c.done
      ? "It's tonight"
      : `Countdown: ${pad2(c.days)}d ${pad2(c.hours)}h ${pad2(c.minutes)}m ${pad2(c.seconds)}s`,
    '',
    `Date: ${event.dateLabel}`,
    `Time: ${event.timeLabel}`,
    `City: ${event.city}`,
    `Dress: ${event.dressCode}`,
    `Venue: ${event.venueName}`,
    `RSVP: ${STATUS_LABEL[rsvp?.status] || rsvp?.status || ''}`,
  ]
  if (rsvp?.guest_name) lines.push(`Coming with: ${rsvp.guest_name}`)
  lines.push(`Map: ${publicOrigin()}/map`)
  if (inviteUrl) {
    lines.push('', `Invite: ${inviteUrl}`)
  }
  lines.push('', `Hosted by ${event.hosts}`, '', `You're receiving this because you RSVP'd to ${event.title}.`)
  return lines.join('\n')
}

export function buildInviteEmail(rsvp, inviteUrl, event = DEFAULT_EVENT) {
  const name = firstName(rsvp.name)
  const subject = `RSVP confirmed — ${event.title}`
  const intro = `Your place is saved, ${name}. Here's everything for the evening — we can't wait to celebrate with you.`
  const html = shell(event, {
    preheader: `RSVP confirmed · ${event.dateLabel} · ${event.timeLabel} · ${event.city}`,
    eyebrow: "You're on the list",
    headline: `Thank you, ${name}`,
    intro,
    detailPairs: detailPairsFor(event, rsvp),
  })
  const text = plainText(event, {
    headline: `Thank you, ${name}`,
    intro,
    rsvp,
    inviteUrl,
  })
  return { subject, html, text }
}

export function buildReminderEmail(rsvp, daysLeft, inviteUrl, event = DEFAULT_EVENT) {
  const when = daysLeft === 1 ? 'tomorrow' : `in ${daysLeft} days`
  const name = firstName(rsvp.name)
  const subject = `Reminder — ${event.title} is ${when}`
  const intro = `Hi ${name}, a quick reminder that the reunion is ${when}. Save the evening — we can't wait.`
  const html = shell(event, {
    preheader: `${event.title} is ${when}`,
    eyebrow: 'Friendly reminder',
    headline: `See you ${when}`,
    intro,
    detailPairs: detailPairsFor(event, rsvp),
  })
  const text = plainText(event, { headline: `See you ${when}`, intro, rsvp, inviteUrl })
  return { subject, html, text }
}

export function buildCustomEmail({ subject, body, inviteUrl, event = DEFAULT_EVENT }) {
  const html = shell(event, {
    preheader: subject,
    eyebrow: 'Update from the hosts',
    headline: event.title,
    intro: body,
    detailPairs: [
      [
        { label: 'Date', value: event.dateLabel },
        { label: 'Time', value: event.timeLabel },
      ],
    ],
  })
  const text = plainText(event, {
    headline: event.title,
    intro: body,
    rsvp: { status: 'yes' },
    inviteUrl,
  })
  return { subject, html, text }
}

export async function sendMail({ to, subject, html, text, event = DEFAULT_EVENT }) {
  const from = process.env.GMAIL_USER
  const site = (process.env.SITE_URL || 'https://reunion-srishan.vercel.app').replace(/\/$/, '')
  const info = await transporter().sendMail({
    from: `"${event.hosts}" <${from}>`,
    replyTo: from,
    to,
    subject,
    text: text || subject,
    html,
    headers: {
      'List-Unsubscribe': `<mailto:${from}?subject=Unsubscribe%20reunion%20emails>, <${site}/admin>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
      'X-Entity-Ref-ID': `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
    },
  })
  return info
}

export async function logEmail(supabase, row) {
  const { error } = await supabase.from('email_logs').insert(row)
  if (error) {
    console.error('email_logs insert failed:', error.message)
  }
  return { error }
}

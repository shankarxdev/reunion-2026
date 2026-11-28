import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  Bell,
  Calendar,
  CalendarX,
  CheckCircle2,
  Download,
  HelpCircle,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MapPinned,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Send,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useEvent } from '../hooks/useEventSettings'
import { useRsvps } from '../hooks/useRsvps'
import {
  DRINK_OPTIONS,
  FIXED_TIME_LABEL,
  dateInputToEndIso,
  dateInputToStartIso,
  formatDateLabel,
  headcountFor,
  isoToDateInput,
} from '../lib/event'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

const ADMIN_SESSION_KEY = 'kolkata-reunion-admin'
const ADMIN_USERNAME = import.meta.env.VITE_ADMIN_USERNAME || 'admin'
const ADMIN_PASSWORD = import.meta.env.VITE_ADMIN_PASSWORD || 'admin'

const STATUS_META = {
  yes: { label: 'Going', className: 'text-gold bg-gold/10 border-gold/25' },
  maybe: { label: 'Maybe', className: 'text-terracotta bg-terracotta/10 border-terracotta/25' },
  no: { label: "Can't make it", className: 'text-mist bg-cream/5 border-cream/10' },
}

function formatWhen(iso) {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(iso))
}

async function readApiJson(res) {
  const text = await res.text()
  try {
    return text ? JSON.parse(text) : {}
  } catch {
    throw new Error(text.slice(0, 180).trim() || `Request failed (${res.status})`)
  }
}

function csvEscape(value) {
  const str = value == null ? '' : String(value)
  if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`
  return str
}

function downloadCsv(rows) {
  const header = [
    'Name',
    'Email',
    'Status',
    'Extra guests',
    'Guest name',
    'Headcount',
    'Preferences',
    'Message',
    'Submitted (IST)',
  ]
  const lines = [
    header.join(','),
    ...rows.map((r) =>
      [
        csvEscape(r.name),
        csvEscape(r.email || ''),
        csvEscape(STATUS_META[r.status]?.label || r.status),
        r.guests_count ?? 0,
        csvEscape(r.guest_name || ''),
        headcountFor(r),
        csvEscape((r.preferences || []).join('; ')),
        csvEscape(r.message || ''),
        csvEscape(formatWhen(r.created_at)),
      ].join(','),
    ),
  ]
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `reunion-rsvps-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

function AdminLogin({ onUnlock }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (username.trim() !== ADMIN_USERNAME || password !== ADMIN_PASSWORD) {
      setError('Incorrect username or password.')
      return
    }
    sessionStorage.setItem(ADMIN_SESSION_KEY, '1')
    onUnlock()
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-night px-5">
      <div className="hero-glow pointer-events-none absolute inset-0" aria-hidden="true" />
      <form
        onSubmit={handleSubmit}
        className="relative w-full max-w-sm space-y-5 rounded-3xl border border-cream/10 bg-night-2/80 p-7 shadow-[0_40px_100px_-50px_rgba(0,0,0,0.9)]"
      >
        <div className="text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gold/10 text-gold ring-1 ring-gold/25">
            <Lock className="h-5 w-5" strokeWidth={1.75} />
          </span>
          <h1 className="mt-5 font-display text-3xl font-medium text-cream">Host dashboard</h1>
          <p className="mt-2 text-sm text-mist">Sign in to view all RSVPs.</p>
        </div>

        <label className="block space-y-2">
          <span className="label">Username</span>
          <input
            type="text"
            value={username}
            onChange={(e) => {
              setUsername(e.target.value)
              setError('')
            }}
            className="field"
            autoComplete="username"
            autoFocus
            required
          />
        </label>

        <label className="block space-y-2">
          <span className="label">Password</span>
          <input
            type="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value)
              setError('')
            }}
            className="field"
            autoComplete="current-password"
            required
          />
        </label>

        {error && (
          <p role="alert" className="rounded-xl border border-red-400/20 bg-red-400/[0.06] px-4 py-3 text-sm text-red-200">
            {error}
          </p>
        )}

        <button type="submit" className="btn btn-primary w-full py-3.5">
          Unlock
        </button>

        <Link to="/" className="block text-center text-xs text-mist transition-colors hover:text-cream">
          ← Back to invite
        </Link>
      </form>
    </div>
  )
}

const KIND_LABEL = {
  invite: 'Invite',
  reminder: 'Reminder',
  reminder_1d: 'Reminder (T-1)',
  reminder_2d: 'Reminder (T-2)',
  custom: 'Custom',
}

function AdminHeaderMeta() {
  const { event } = useEvent()
  return (
    <p className="mt-0.5 text-xs text-mist">
      {event.title} · {event.dateLabel}
    </p>
  )
}

function EventSettingsModal({ open, onClose }) {
  const { event, saveEvent, fromDb, error: loadError } = useEvent()
  const [form, setForm] = useState(() => ({
    title: event.title,
    hosts: event.hosts,
    date: isoToDateInput(event.startIso),
    dressCode: event.dressCode,
    city: event.city,
    venueName: event.venue.name,
    venueAddress: event.venue.address,
    mapsUrl: event.venue.mapsUrl,
  }))
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setForm({
      title: event.title,
      hosts: event.hosts,
      date: isoToDateInput(event.startIso),
      dressCode: event.dressCode,
      city: event.city,
      venueName: event.venue.name,
      venueAddress: event.venue.address,
      mapsUrl: event.venue.mapsUrl,
    })
    setError('')
    setMessage('')
  }, [open, event])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  if (!open) return null

  const update = (patch) => setForm((f) => ({ ...f, ...patch }))

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')
    try {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date)) {
        throw new Error('Please pick a valid date.')
      }
      const saved = await saveEvent({
        title: form.title.trim(),
        hosts: form.hosts.trim(),
        dateLabel: formatDateLabel(form.date),
        timeLabel: FIXED_TIME_LABEL,
        startIso: dateInputToStartIso(form.date),
        endIso: dateInputToEndIso(form.date),
        dressCode: form.dressCode.trim(),
        city: form.city.trim(),
        venue: {
          name: form.venueName.trim(),
          address: form.venueAddress.trim(),
          mapsUrl: form.mapsUrl.trim(),
        },
      })
      setMessage(`Saved. Invite page now shows ${saved.dateLabel} · ${FIXED_TIME_LABEL}.`)
    } catch (err) {
      const missing =
        err.message?.includes('event_settings') ||
        err.message?.includes('schema cache') ||
        err.message?.includes('PGRST205') ||
        err.message?.includes('relation')
      setError(
        missing
          ? 'Database table missing. Run supabase/event-settings.sql in the Supabase SQL Editor, then save again.'
          : err.message || 'Could not save event details.',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="event-settings-title">
      <button type="button" className="absolute inset-0 bg-night/75 backdrop-blur-sm" aria-label="Close" onClick={onClose} />
      <div className="relative z-10 flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border border-cream/10 bg-night-2 shadow-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-cream/[0.06] px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            <MapPinned className="h-4 w-4 shrink-0 text-gold" />
            <div className="min-w-0">
              <h2 id="event-settings-title" className="font-display text-lg text-cream">
                Event & venue
              </h2>
              <p className={`text-[11px] ${fromDb ? 'text-gold/80' : 'text-terracotta/90'}`}>
                {fromDb ? 'Live from DB' : 'Not in DB yet'}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="btn btn-ghost px-2.5 py-2" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={save} className="overflow-y-auto px-4 py-3.5 sm:px-5">
          {(error || loadError) && (
            <p role="alert" className="mb-3 rounded-xl border border-red-400/20 bg-red-400/[0.06] px-3 py-2 text-xs text-red-200">
              {error || loadError}
            </p>
          )}

          <div className="grid gap-2.5 sm:grid-cols-2">
            <label className="block space-y-1 sm:col-span-2">
              <span className="label">Event name</span>
              <input value={form.title} onChange={(e) => update({ title: e.target.value })} className="field py-2.5" required />
            </label>
            <label className="block space-y-1">
              <span className="label">Hosts</span>
              <input value={form.hosts} onChange={(e) => update({ hosts: e.target.value })} className="field py-2.5" required />
            </label>
            <label className="block space-y-1">
              <span className="label">Date</span>
              <input
                type="date"
                value={form.date}
                onChange={(e) => update({ date: e.target.value })}
                className="field py-2.5"
                required
              />
              <span className="mt-1 block text-[11px] text-mist">Time is always 5:00 PM onwards (IST).</span>
            </label>
            <label className="block space-y-1">
              <span className="label">Dress code</span>
              <input value={form.dressCode} onChange={(e) => update({ dressCode: e.target.value })} className="field py-2.5" required />
            </label>
            <label className="block space-y-1">
              <span className="label">City</span>
              <input value={form.city} onChange={(e) => update({ city: e.target.value })} className="field py-2.5" required />
            </label>
            <label className="block space-y-1">
              <span className="label">Venue name</span>
              <input value={form.venueName} onChange={(e) => update({ venueName: e.target.value })} className="field py-2.5" required />
            </label>
            <label className="block space-y-1">
              <span className="label">Venue address</span>
              <input value={form.venueAddress} onChange={(e) => update({ venueAddress: e.target.value })} className="field py-2.5" required />
            </label>
            <label className="block space-y-1 sm:col-span-2">
              <span className="label">Maps URL <span className="font-normal normal-case tracking-normal text-mist">(optional)</span></span>
              <input
                value={form.mapsUrl}
                onChange={(e) => update({ mapsUrl: e.target.value })}
                placeholder="https://maps.google.com/…"
                className="field py-2.5"
              />
              <span className="block text-[11px] leading-relaxed text-mist/80">
                Emails link to a stable <span className="text-cream/70">/map</span> redirect — update this anytime and past invites follow the new place.
              </span>
            </label>

            {message && (
              <p className="sm:col-span-2 rounded-xl border border-gold/20 bg-gold/[0.06] px-3 py-2 text-xs text-cream/90">
                {message}
              </p>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-2 border-t border-cream/[0.06] pt-3.5">
            <button type="submit" disabled={saving} className="btn btn-primary">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {saving ? 'Saving…' : 'Save'}
            </button>
            <button type="button" onClick={onClose} className="btn btn-ghost">
              Close
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function EmailLogsPanel({ refreshKey }) {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [resendingId, setResendingId] = useState(null)
  const [open, setOpen] = useState(false)

  const load = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setLogs([])
      setLoading(false)
      return
    }
    setLoading(true)
    const { data, error: err } = await supabase
      .from('email_logs')
      .select('id, rsvp_id, to_email, kind, subject, status, error, created_at')
      .order('created_at', { ascending: false })
      .limit(100)
    setError(err ? err.message : '')
    setLogs(err ? [] : data || [])
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load, refreshKey])

  const resend = async (log) => {
    setResendingId(log.id)
    setError('')
    try {
      const res = await fetch('/api/resend-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': ADMIN_PASSWORD,
        },
        body: JSON.stringify({ log_id: log.id }),
      })
      const data = await readApiJson(res)
      if (!res.ok) throw new Error(data.error || 'Resend failed')
      await load()
    } catch (err) {
      setError(err.message || 'Resend failed')
    } finally {
      setResendingId(null)
    }
  }

  return (
    <section className="rounded-2xl border border-cream/10 bg-night-2/50 p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Mail className="h-4 w-4 text-gold" />
          <h2 className="font-display text-lg text-cream">Email logs</h2>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={load} className="btn btn-ghost px-3 py-1.5 text-xs">
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
          <button type="button" onClick={() => setOpen((v) => !v)} className="btn btn-ghost px-3 py-1.5 text-xs">
            {open ? 'Hide' : 'Show'}
          </button>
        </div>
      </div>

      {open && (
        <>
          {error && (
            <p role="alert" className="mt-3 rounded-xl border border-red-400/20 bg-red-400/[0.06] px-3 py-2 text-xs text-red-200">
              {error}
            </p>
          )}

          {loading ? (
            <div className="mt-3 flex items-center gap-2 text-xs text-mist">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading…
            </div>
          ) : logs.length === 0 ? (
            <p className="mt-3 text-center text-xs text-mist">No email logs yet.</p>
          ) : (
            <ul className="mt-3 max-h-72 divide-y divide-cream/[0.06] overflow-y-auto rounded-xl border border-cream/10">
              {logs.map((log) => {
                const ok = log.status === 'sent'
                return (
                  <li key={log.id} className="flex flex-col gap-2 bg-night/30 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                            ok
                              ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300'
                              : 'border-red-400/25 bg-red-400/10 text-red-200'
                          }`}
                        >
                          {ok ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                          {ok ? 'Success' : 'Failed'}
                        </span>
                        <span className="text-[10px] text-cream/70">{KIND_LABEL[log.kind] || log.kind}</span>
                        <span className="text-[10px] text-mist">{formatWhen(log.created_at)}</span>
                      </div>
                      <p className="mt-1 truncate text-xs font-medium text-cream">{log.to_email}</p>
                      {!ok && log.error && <p className="mt-0.5 text-[10px] text-red-200/80">{log.error}</p>}
                    </div>
                    {!ok && (
                      <button
                        type="button"
                        onClick={() => resend(log)}
                        disabled={resendingId === log.id}
                        className="btn btn-ghost shrink-0 px-3 py-1.5 text-xs"
                      >
                        {resendingId === log.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <RotateCcw className="h-3.5 w-3.5 text-gold" />
                        )}
                        Resend
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}
    </section>
  )
}

function ReminderBlastPanel({ onSent }) {
  const [days, setDays] = useState(2)
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  const send = async (e) => {
    e.preventDefault()
    const label = days === 1 ? '1 day before' : '2 days before'
    const ok = window.confirm(
      `Send “${label}” reminder emails to everyone who’s Going or Maybe?`,
    )
    if (!ok) return

    setSending(true)
    setError('')
    setResult(null)
    try {
      const res = await fetch('/api/send-reminders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': ADMIN_PASSWORD,
        },
        body: JSON.stringify({ days }),
      })
      const data = await readApiJson(res)
      if (!res.ok) throw new Error(data.error || 'Reminder send failed')
      setResult(data)
      onSent?.()
    } catch (err) {
      setError(err.message || 'Reminder send failed')
    } finally {
      setSending(false)
    }
  }

  return (
    <section className="rounded-2xl border border-cream/10 bg-night-2/50 p-3.5 sm:p-4">
      <div className="flex items-center gap-2">
        <Bell className="h-4 w-4 text-gold" />
        <h2 className="font-display text-lg text-cream">Send reminders</h2>
      </div>
      <p className="mt-1 text-xs text-mist">Email Going + Maybe. Pick 1 or 2 days before, then send.</p>

      <form onSubmit={send} className="mt-3 space-y-3">
        <div className="grid grid-cols-2 gap-2">
          {[
            { value: 2, label: '2 days before' },
            { value: 1, label: '1 day before' },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setDays(opt.value)}
              className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors ${
                days === opt.value
                  ? 'border-gold/50 bg-gold/15 text-gold'
                  : 'border-cream/10 text-mist hover:border-cream/25 hover:text-cream'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {error && (
          <p role="alert" className="rounded-xl border border-red-400/20 bg-red-400/[0.06] px-3 py-2 text-xs text-red-200">
            {error}
          </p>
        )}
        {result && (
          <p className="rounded-xl border border-gold/20 bg-gold/[0.06] px-3 py-2 text-xs text-cream/90">
            Sent {result.sent} · Failed {result.failed} · Attempted {result.attempted}
          </p>
        )}

        <button type="submit" disabled={sending} className="btn btn-primary w-full sm:w-auto">
          {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          {sending ? 'Sending…' : 'Send reminders'}
        </button>
      </form>
    </section>
  )
}

function StatCard({ label, value, hint, accent = 'text-cream' }) {
  return (
    <div className="rounded-xl border border-cream/10 bg-night-2/60 px-3 py-3">
      <p className="label text-[10px]">{label}</p>
      <p className={`mt-1 font-display text-3xl font-medium lining-nums tabular-nums ${accent}`}>{value}</p>
      {hint && <p className="mt-0.5 text-[11px] text-mist">{hint}</p>}
    </div>
  )
}

function AdminDashboard() {
  const { rsvps, loading, error, stats, isDemo, deleteRsvp } = useRsvps()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [sortKey, setSortKey] = useState('created_at')
  const [sortDir, setSortDir] = useState('desc')
  const [deletingId, setDeletingId] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const [remindingId, setRemindingId] = useState(null)
  const [logsKey, setLogsKey] = useState(0)
  const [eventOpen, setEventOpen] = useState(false)

  const handleReminder = async (r) => {
    if (!r.email) {
      setDeleteError('This guest has no email address.')
      return
    }
    setRemindingId(r.id)
    setDeleteError('')
    try {
      const res = await fetch('/api/send-guest-reminder', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': ADMIN_PASSWORD,
        },
        body: JSON.stringify({ rsvp_id: r.id }),
      })
      const data = await readApiJson(res)
      if (!res.ok) throw new Error(data.error || 'Reminder failed')
      setLogsKey((k) => k + 1)
    } catch (err) {
      setDeleteError(err.message || 'Could not send reminder.')
    } finally {
      setRemindingId(null)
    }
  }

  const handleDelete = async (r) => {
    const ok = window.confirm(`Delete ${r.name}'s RSVP? This cannot be undone.`)
    if (!ok) return
    setDeletingId(r.id)
    setDeleteError('')
    try {
      await deleteRsvp(r.id)
    } catch (err) {
      setDeleteError(
        err.message?.includes('policy') || err.message?.includes('permission')
          ? 'Delete blocked by database policy. Run supabase/add-delete-policy.sql in the SQL Editor once.'
          : err.message || 'Could not delete guest.',
      )
    } finally {
      setDeletingId(null)
    }
  }

  const declined = useMemo(() => rsvps.filter((r) => r.status === 'no').length, [rsvps])

  const drinkStats = useMemo(() => {
    const counts = Object.fromEntries(DRINK_OPTIONS.map((d) => [d, 0]))
    for (const r of rsvps) {
      if (r.status === 'no') continue
      for (const pref of r.preferences || []) {
        if (counts[pref] != null) counts[pref] += 1
      }
    }
    return DRINK_OPTIONS.map((name) => ({ name, count: counts[name] })).sort((a, b) => b.count - a.count)
  }, [rsvps])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    let list = rsvps
    if (statusFilter !== 'all') list = list.filter((r) => r.status === statusFilter)
    if (q) {
      list = list.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          (r.email || '').toLowerCase().includes(q) ||
          (r.guest_name || '').toLowerCase().includes(q) ||
          (r.message || '').toLowerCase().includes(q) ||
          (r.preferences || []).some((p) => p.toLowerCase().includes(q)),
      )
    }

    const dir = sortDir === 'asc' ? 1 : -1
    return [...list].sort((a, b) => {
      if (sortKey === 'name') return a.name.localeCompare(b.name) * dir
      if (sortKey === 'status') return a.status.localeCompare(b.status) * dir
      if (sortKey === 'guests_count') return ((a.guests_count || 0) - (b.guests_count || 0)) * dir
      if (sortKey === 'headcount') return (headcountFor(a) - headcountFor(b)) * dir
      return (new Date(a.created_at) - new Date(b.created_at)) * dir
    })
  }, [rsvps, query, statusFilter, sortKey, sortDir])

  const toggleSort = (key) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else {
      setSortKey(key)
      setSortDir(key === 'name' ? 'asc' : 'desc')
    }
  }

  const sortMark = (key) => (sortKey === key ? (sortDir === 'asc' ? ' ↑' : ' ↓') : '')

  const logout = () => {
    sessionStorage.removeItem(ADMIN_SESSION_KEY)
    window.location.reload()
  }

  return (
    <div className="min-h-dvh bg-night text-cream">
      <header className="sticky top-0 z-30 border-b border-cream/[0.06] bg-night/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div>
            <p className="label text-gold">Host only</p>
            <h1 className="font-display text-2xl font-medium leading-tight sm:text-3xl">RSVP dashboard</h1>
            <AdminHeaderMeta />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setEventOpen(true)} className="btn btn-ghost px-4 py-2 text-xs">
              <Calendar className="h-3.5 w-3.5 text-gold" />
              Event
            </button>
            <Link to="/" className="btn btn-ghost px-4 py-2 text-xs">
              <ArrowLeft className="h-3.5 w-3.5" />
              Invite
            </Link>
            <button type="button" onClick={() => downloadCsv(filtered)} className="btn btn-ghost px-4 py-2 text-xs">
              <Download className="h-3.5 w-3.5 text-gold" />
              Export CSV
            </button>
            <button type="button" onClick={logout} className="btn btn-ghost px-4 py-2 text-xs">
              <LogOut className="h-3.5 w-3.5" />
              Lock
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-4 px-4 py-4 sm:px-6 sm:py-5">
        {!isSupabaseConfigured && (
          <p className="rounded-xl border border-cream/10 bg-night-2 px-4 py-3 text-sm text-mist">
            Demo mode — connect Supabase env vars to see live RSVPs.
          </p>
        )}
        {isDemo && isSupabaseConfigured && (
          <p className="rounded-xl border border-cream/10 bg-night-2 px-4 py-3 text-sm text-mist">
            Showing local demo data.
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-xl border border-red-400/20 bg-red-400/[0.06] px-4 py-3 text-sm text-red-200">
            Couldn&apos;t load RSVPs: {error}
          </p>
        )}

        <section className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <StatCard label="Responses" value={rsvps.length} accent="text-cream" />
          <StatCard label="Going" value={stats.going} accent="text-gold" />
          <StatCard label="Maybe" value={stats.maybe} accent="text-terracotta" />
          <StatCard label="Can't make it" value={declined} accent="text-mist" />
          <StatCard
            label="Expected headcount"
            value={stats.totalHeadcount}
            hint="Going + maybe, incl. +1 guests"
            accent="text-gold-bright"
          />
        </section>

        <ReminderBlastPanel onSent={() => setLogsKey((k) => k + 1)} />

        <section className="rounded-2xl border border-cream/10 bg-night-2/50 p-3.5 sm:p-4">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-gold" />
            <h2 className="font-display text-lg text-cream">Drink & vibe poll</h2>
          </div>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {drinkStats.map(({ name, count }) => (
              <li
                key={name}
                className="flex items-center justify-between gap-3 rounded-xl border border-cream/10 bg-night/40 px-3.5 py-3"
              >
                <span className="text-sm text-cream/90">{name}</span>
                <span className="font-display text-2xl lining-nums text-gold">{count}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative min-w-0 flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mist" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name, email, note, or preference"
                className="field pl-10"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'all', label: 'All' },
                { id: 'yes', label: 'Going' },
                { id: 'maybe', label: 'Maybe' },
                { id: 'no', label: "Can't" },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    statusFilter === f.id
                      ? 'border-gold/50 bg-gold/15 text-gold'
                      : 'border-cream/10 text-mist hover:border-cream/25 hover:text-cream'
                  }`}
                >
                  {f.label}
                </button>
              ))}
              <span className="ml-1 inline-flex items-center gap-1.5 text-xs text-mist">
                <RefreshCw className="h-3 w-3" />
                Live
              </span>
            </div>
          </div>

          {deleteError && (
            <p role="alert" className="rounded-xl border border-red-400/20 bg-red-400/[0.06] px-4 py-3 text-sm text-red-200">
              {deleteError}
            </p>
          )}

          {loading ? (
            <div className="flex items-center justify-center gap-2 rounded-3xl border border-cream/10 py-20 text-mist">
              <Loader2 className="h-5 w-5 animate-spin" />
              Loading responses…
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-cream/15 px-6 py-16 text-center">
              <HelpCircle className="mx-auto h-8 w-8 text-mist/50" />
              <p className="mt-4 font-display text-2xl italic text-cream">No matching RSVPs</p>
              <p className="mt-2 text-sm text-mist">Try another filter or search.</p>
            </div>
          ) : (
            <>
              {/* Mobile cards */}
              <ul className="space-y-2 lg:hidden">
                {filtered.map((r) => {
                  const meta = STATUS_META[r.status] || STATUS_META.maybe
                  const prefs = r.preferences || []
                  return (
                    <li key={r.id} className="rounded-xl border border-cream/10 bg-night-2/60 p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-cream">{r.name}</p>
                          <p className="mt-0.5 truncate text-[11px] text-mist">{r.email || '—'}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${meta.className}`}>
                            {meta.label}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleReminder(r)}
                            disabled={remindingId === r.id || !r.email}
                            className="rounded-full border border-gold/25 p-1.5 text-gold transition-colors hover:bg-gold/10 disabled:opacity-50"
                            aria-label={`Send reminder to ${r.name}`}
                            title="Send reminder"
                          >
                            {remindingId === r.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Bell className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(r)}
                            disabled={deletingId === r.id}
                            className="rounded-full border border-red-400/20 p-1.5 text-red-200/80 transition-colors hover:border-red-400/40 hover:bg-red-400/10 hover:text-red-100 disabled:opacity-50"
                            aria-label={`Delete ${r.name}`}
                          >
                            {deletingId === r.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                      <p className="mt-2 text-[11px] text-mist">
                        +{r.status === 'no' ? 0 : r.guests_count || 0}
                        {r.guest_name ? ` · ${r.guest_name}` : ''}
                        {' · '}HC {headcountFor(r)}
                        {' · '}
                        {formatWhen(r.created_at)}
                      </p>
                      {prefs.length > 0 && (
                        <p className="mt-1.5 select-text whitespace-pre-wrap break-words text-[11px] leading-relaxed text-cream/75">
                          {prefs.join(' · ')}
                        </p>
                      )}
                      {r.message && (
                        <p className="mt-1.5 select-text whitespace-pre-wrap break-words border-l-2 border-gold/40 pl-2 text-xs italic leading-relaxed text-cream/85">
                          {r.message}
                        </p>
                      )}
                    </li>
                  )
                })}
              </ul>

              {/* Desktop table */}
              <div className="hidden overflow-x-auto rounded-2xl border border-cream/10 lg:block">
                <table className="w-full min-w-[880px] border-collapse text-left text-xs">
                  <thead className="bg-night-2 text-[10px] uppercase tracking-wider text-mist">
                    <tr>
                      {[
                        ['name', 'Name'],
                        ['email', 'Email'],
                        ['status', 'Status'],
                        ['guests_count', '+ Guests'],
                        ['guest_name', 'Guest'],
                        ['headcount', 'HC'],
                        ['prefs', 'Preferences'],
                        ['message', 'Note / song'],
                        ['created_at', 'Submitted'],
                        ['actions', ''],
                      ].map(([key, label]) => (
                        <th key={key} className="whitespace-nowrap px-2.5 py-2 font-semibold">
                          {key === 'prefs' || key === 'message' || key === 'guest_name' || key === 'email' || key === 'actions' ? (
                            label
                          ) : (
                            <button
                              type="button"
                              onClick={() => toggleSort(key)}
                              className="transition-colors hover:text-cream"
                            >
                              {label}
                              {sortMark(key)}
                            </button>
                          )}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-cream/[0.06]">
                    {filtered.map((r) => {
                      const meta = STATUS_META[r.status] || STATUS_META.maybe
                      const prefs = r.preferences || []
                      return (
                        <tr key={r.id} className="bg-night/40 transition-colors hover:bg-night-2/80">
                          <td className="whitespace-nowrap px-2.5 py-1.5 font-medium text-cream">{r.name}</td>
                          <td className="max-w-[140px] truncate px-2.5 py-1.5 text-cream/80" title={r.email || ''}>
                            {r.email || '—'}
                          </td>
                          <td className="px-2.5 py-1.5">
                            <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${meta.className}`}>
                              {meta.label}
                            </span>
                          </td>
                          <td className="px-2.5 py-1.5 tabular-nums text-cream/90">
                            {r.status === 'no' ? '—' : r.guests_count || 0}
                          </td>
                          <td className="max-w-[100px] truncate px-2.5 py-1.5 text-cream/90" title={r.guest_name || ''}>
                            {r.guest_name || '—'}
                          </td>
                          <td className="px-2.5 py-1.5 tabular-nums text-cream/90">{headcountFor(r)}</td>
                          <td className="min-w-[160px] max-w-[260px] px-2.5 py-1.5">
                            {prefs.length > 0 ? (
                              <p className="select-text whitespace-pre-wrap break-words text-[11px] leading-relaxed text-cream/80">
                                {prefs.join(' · ')}
                              </p>
                            ) : (
                              <span className="text-mist/60">—</span>
                            )}
                          </td>
                          <td className="min-w-[220px] max-w-[320px] px-2.5 py-1.5 text-cream/85">
                            {r.message ? (
                              <p className="select-text whitespace-pre-wrap break-words leading-relaxed">
                                {r.message}
                              </p>
                            ) : (
                              <span className="text-mist/60">—</span>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-1.5 text-mist">{formatWhen(r.created_at)}</td>
                          <td className="px-2.5 py-1.5">
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleReminder(r)}
                                disabled={remindingId === r.id || !r.email}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-gold/25 text-gold transition-colors hover:bg-gold/10 disabled:opacity-50"
                                aria-label={`Send reminder to ${r.name}`}
                                title="Send reminder"
                              >
                                {remindingId === r.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Bell className="h-3.5 w-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(r)}
                                disabled={deletingId === r.id}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-red-400/20 text-red-200/80 transition-colors hover:border-red-400/40 hover:bg-red-400/10 hover:text-red-100 disabled:opacity-50"
                                aria-label={`Delete ${r.name}`}
                                title="Delete"
                              >
                                {deletingId === r.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              <p className="text-xs text-mist">
                Showing {filtered.length} of {rsvps.length} responses
                {statusFilter === 'all' && !query
                  ? null
                  : ' · filtered'}
              </p>
            </>
          )}
        </section>

        <EmailLogsPanel refreshKey={logsKey} />

        <p className="flex items-start gap-2 pb-8 text-xs text-mist/70">
          <CalendarX className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Soft password gate for hosts only. RSVP data is also readable via the public anon key — keep the invite link private.
        </p>
      </main>

      <EventSettingsModal open={eventOpen} onClose={() => setEventOpen(false)} />
    </div>
  )
}

export default function AdminPage() {
  const [unlocked, setUnlocked] = useState(() => sessionStorage.getItem(ADMIN_SESSION_KEY) === '1')

  if (!unlocked) return <AdminLogin onUnlock={() => setUnlocked(true)} />
  return <AdminDashboard />
}

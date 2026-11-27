import { useState } from 'react'
import {
  Beer,
  CalendarHeart,
  CalendarX,
  CupSoda,
  GlassWater,
  HelpCircle,
  Loader2,
  Martini,
  NotebookPen,
  PencilLine,
  UserMinus,
  UserPlus,
  Utensils,
} from 'lucide-react'
import {
  DRINK_OPTIONS,
  STATUS_OPTIONS,
  findRsvpByNormalizedName,
  sanitizePersonName,
} from '../lib/event'
import { fireCelebration } from '../lib/confetti'
import { CornerAccents } from './ui'

const STATUS_ICONS = { yes: CalendarHeart, maybe: HelpCircle, no: CalendarX }
const PREF_ICONS = {
  Whiskey: GlassWater,
  Cocktails: Martini,
  Beer,
  'Non-Alcoholic': CupSoda,
  'Just for the Food': Utensils,
}

const SUMMARY_COPY = {
  yes: 'We’ll see you on December 4.',
  maybe: 'We’ve saved you a spot — let us know when you’re sure.',
  no: 'We’ll miss you. Thank you for letting us know.',
}

const MAX_GUESTS = 1
const MAX_MESSAGE = 280

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function initialForm(rsvp) {
  if (!rsvp) {
    return {
      name: '',
      email: '',
      status: 'yes',
      guests_count: 0,
      guest_name: '',
      preferences: [],
      message: '',
    }
  }
  return {
    name: rsvp.name || '',
    email: rsvp.email || '',
    status: rsvp.status || 'yes',
    guests_count: Math.min(rsvp.guests_count ?? 0, MAX_GUESTS),
    guest_name: rsvp.guest_name || '',
    preferences: rsvp.preferences || [],
    message: rsvp.message || '',
  }
}

function Summary({ rsvp, onEdit }) {
  const firstName = rsvp.name.split(' ')[0]
  const prefs = rsvp.preferences || []

  return (
    <div className="relative rounded-3xl border border-gold/25 bg-night p-6 text-center sm:p-10">
      <CornerAccents onMount />
      <span className="hero-in mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gold/10 text-gold ring-1 ring-gold/30">
        <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            className="draw-in"
            style={{ '--d': '200ms' }}
            d="M5 12.5l4.5 4.5L19 7.5"
            pathLength="1"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.28em] text-gold">
        You&apos;re on the list
      </p>
      <h3 className="mt-2 font-display text-4xl font-medium text-cream">Thank you, {firstName}</h3>
      <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-mist">
        {SUMMARY_COPY[rsvp.status]}
        {rsvp.status !== 'no' && rsvp.guests_count > 0 &&
          (rsvp.guest_name
            ? ` You’re bringing ${rsvp.guest_name}.`
            : ` You’re bringing ${rsvp.guests_count} guest${rsvp.guests_count > 1 ? 's' : ''}.`)}
        {rsvp.email
          ? ` A confirmation was sent to ${rsvp.email}. Please check your spam folder if you don’t see it.`
          : ''}
      </p>

      {prefs.length > 0 && (
        <ul className="mt-6 flex flex-wrap justify-center gap-2">
          {prefs.map((p) => (
            <li key={p} className="rounded-full border border-cream/10 px-3 py-1 text-xs text-cream/80">
              {p}
            </li>
          ))}
        </ul>
      )}

      <button type="button" onClick={onEdit} className="btn btn-ghost mt-8">
        <PencilLine className="h-4 w-4 text-gold" />
        Edit response
      </button>
    </div>
  )
}

export default function RsvpForm({ myRsvp, rsvps = [], onSubmit }) {
  const [form, setForm] = useState(() => initialForm(myRsvp))
  const [editing, setEditing] = useState(!myRsvp)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const update = (patch) => setForm((f) => ({ ...f, ...patch }))

  const togglePref = (pref) =>
    setForm((f) => ({
      ...f,
      preferences: f.preferences.includes(pref)
        ? f.preferences.filter((p) => p !== pref)
        : [...f.preferences, pref],
    }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const name = sanitizePersonName(form.name)
    if (!name) {
      setError('Please enter your name using letters only.')
      return
    }

    const email = form.email.trim().toLowerCase()
    if (!email || !EMAIL_RE.test(email)) {
      setError('Please enter a valid email address.')
      return
    }

    const duplicateSelf = findRsvpByNormalizedName(rsvps, name, { excludeId: myRsvp?.id })
    if (duplicateSelf) {
      setError(`${duplicateSelf.name} already has an RSVP. Use the same device to edit it, or pick a different name.`)
      return
    }

    const bringingGuest = form.status !== 'no' && form.guests_count > 0
    let guestName = null
    if (bringingGuest) {
      guestName = sanitizePersonName(form.guest_name)
      if (!guestName) {
        setError('Please enter the guest’s name using letters only (no commas or punctuation).')
        return
      }
      const existingGuest = findRsvpByNormalizedName(rsvps, guestName, { excludeId: myRsvp?.id })
      if (existingGuest) {
        setError(
          `${existingGuest.name} already RSVP’d on their own — no need to add them as your guest.`,
        )
        return
      }
    }

    if (!form.message.trim()) {
      setError('Please add a note or a song request.')
      return
    }

    setSaving(true)
    try {
      const saved = await onSubmit({
        name,
        email,
        status: form.status,
        guests_count: form.status === 'no' ? 0 : form.guests_count,
        guest_name: guestName,
        preferences: form.preferences,
        message: form.message.trim(),
      })
      setForm((f) => ({ ...f, name, guest_name: guestName || '' }))
      setEditing(false)
      if (form.status !== 'no') fireCelebration()

      // Send invitation email (RSVP is already saved even if mail fails)
      try {
        await fetch('/api/send-invite', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            rsvp_id: saved?.id || myRsvp?.id || null,
            name,
            email,
            status: form.status,
            guest_name: guestName,
          }),
        })
      } catch {
        /* non-blocking */
      }
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  if (myRsvp && !editing) {
    return <Summary rsvp={myRsvp} onEdit={() => setEditing(true)} />
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="relative space-y-6 rounded-3xl border border-cream/10 bg-night p-5 sm:space-y-8 shadow-[0_40px_100px_-50px_rgba(0,0,0,0.9)] sm:p-8"
    >
      <label className="block space-y-2.5">
        <span className="label">Your name</span>
        <input
          value={form.name}
          onChange={(e) => update({ name: e.target.value })}
          onBlur={() => update({ name: sanitizePersonName(form.name) })}
          placeholder="First and last name"
          className="field text-base"
          autoComplete="name"
          required
        />
      </label>

      <label className="block space-y-2.5">
        <span className="label">Email</span>
        <input
          type="email"
          value={form.email}
          onChange={(e) => update({ email: e.target.value })}
          placeholder="you@example.com"
          className="field text-base"
          autoComplete="email"
          required
        />
        <span className="block text-xs text-mist">We’ll send your invite and reminders here.</span>
      </label>

      <fieldset className="space-y-2.5">
        <legend className="label mb-2.5">Will you be there?</legend>
        <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
          {STATUS_OPTIONS.map((opt) => {
            const Icon = STATUS_ICONS[opt.id]
            const active = form.status === opt.id
            return (
              <label
                key={opt.id}
                className={`flex cursor-pointer flex-col items-center gap-2 rounded-2xl border px-2 py-3 text-center transition-colors duration-200 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-gold/40 sm:items-start sm:gap-3 sm:p-4 sm:text-left ${
                  active ? 'border-gold/60 bg-gold/[0.07]' : 'border-cream/10 hover:border-cream/25'
                }`}
              >
                <input
                  type="radio"
                  name="status"
                  value={opt.id}
                  checked={active}
                  onChange={() => update({ status: opt.id })}
                  className="sr-only"
                />
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors duration-200 ${
                    active ? 'bg-gold text-night' : 'bg-cream/[0.06] text-mist'
                  }`}
                >
                  <Icon className="h-4 w-4" strokeWidth={2} />
                </span>
                <span className={`text-xs font-semibold leading-snug sm:text-sm ${active ? 'text-cream' : 'text-cream/80'}`}>
                  {opt.label}
                </span>
              </label>
            )
          })}
        </div>
      </fieldset>

      {form.status !== 'no' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-cream/10 px-4 py-3 sm:py-3.5">
            <div>
              <p className="text-sm font-semibold text-cream">Bringing anyone?</p>
              <p className="mt-0.5 text-xs text-mist">Up to one extra guest</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={form.guests_count <= 0}
                onClick={() => update({ guests_count: Math.max(0, form.guests_count - 1), guest_name: '' })}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-cream/15 text-cream transition-colors duration-200 hover:border-gold/50 disabled:opacity-30"
                aria-label="Fewer guests"
              >
                <UserMinus className="h-4 w-4" />
              </button>
              <span className="w-6 text-center font-display text-2xl font-medium lining-nums text-cream" aria-live="polite">
                {form.guests_count}
              </span>
              <button
                type="button"
                disabled={form.guests_count >= MAX_GUESTS}
                onClick={() => update({ guests_count: Math.min(MAX_GUESTS, form.guests_count + 1) })}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-cream/15 text-cream transition-colors duration-200 hover:border-gold/50 disabled:opacity-30"
                aria-label="More guests"
              >
                <UserPlus className="h-4 w-4" />
              </button>
            </div>
          </div>

          {form.guests_count > 0 && (
            <label className="block space-y-2.5">
              <span className="label">Guest&apos;s name</span>
              <input
                value={form.guest_name}
                onChange={(e) => update({ guest_name: e.target.value })}
                onBlur={() => update({ guest_name: sanitizePersonName(form.guest_name) })}
                placeholder="Name of the person coming with you"
                className="field text-base"
                autoComplete="off"
                required
              />
              <span className="block text-xs text-mist">Letters only — we’ll match against existing RSVPs.</span>
            </label>
          )}
        </div>
      )}

      <div className="space-y-2.5">
        <p className="label">What are you in the mood for?</p>
        <div className="flex flex-wrap gap-2">
          {DRINK_OPTIONS.map((pref) => {
            const active = form.preferences.includes(pref)
            const Icon = PREF_ICONS[pref]
            return (
              <button
                key={pref}
                type="button"
                onClick={() => togglePref(pref)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors duration-200 ${
                  active
                    ? 'border-gold/60 bg-gold/10 text-gold'
                    : 'border-cream/10 text-mist hover:border-cream/25 hover:text-cream'
                }`}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                {pref}
              </button>
            )
          })}
        </div>
      </div>

      <label className="block space-y-2.5">
        <span className="flex items-baseline justify-between">
          <span className="label inline-flex items-center gap-1.5">
            <NotebookPen className="h-3 w-3" strokeWidth={2} />
            A note or song request
          </span>
          <span className="text-[11px] text-mist/60 tabular-nums">
            {form.message.length}/{MAX_MESSAGE}
          </span>
        </span>
        <textarea
          value={form.message}
          onChange={(e) => update({ message: e.target.value })}
          placeholder="A song you'd love to hear, or a note for Sristhi & Shankar"
          rows={3}
          maxLength={MAX_MESSAGE}
          required
          className="field resize-none text-sm leading-relaxed"
        />
      </label>

      {error && (
        <p role="alert" className="rounded-xl border border-red-400/20 bg-red-400/[0.06] px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      )}

      <div className="space-y-3">
        <button type="submit" disabled={saving} className="btn btn-primary w-full py-4 text-[15px]">
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Saving
            </>
          ) : myRsvp ? (
            'Update my RSVP'
          ) : (
            'Send my RSVP'
          )}
        </button>
        {myRsvp && (
          <button
            type="button"
            onClick={() => {
              setForm(initialForm(myRsvp))
              setError('')
              setEditing(false)
            }}
            className="w-full text-center text-xs font-medium text-mist transition-colors hover:text-cream"
          >
            Cancel
          </button>
        )}
      </div>
      <CornerAccents />
    </form>
  )
}

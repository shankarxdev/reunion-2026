import { useEffect, useMemo, useState } from 'react'
import {
  Beer,
  Crown,
  CupSoda,
  Disc3,
  GlassWater,
  Martini,
  PartyPopper,
  Pause,
  Play,
  Sparkles,
  Star,
  Utensils,
  Wine,
  X,
} from 'lucide-react'
import { headcountFor, normalizePersonName } from '../lib/event'
import Ambient from './Ambient'
import { CornerAccents, Flourish, Reveal, SectionHeading, SectionThread } from './ui'

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'yes', label: 'Going' },
  { id: 'maybe', label: 'Maybe' },
]

const STATUS = {
  yes: { label: 'Going', dot: 'bg-gold', avatar: 'text-gold', ring: 'from-gold to-gold/15' },
  maybe: {
    label: 'Maybe',
    dot: 'bg-terracotta',
    avatar: 'text-terracotta',
    ring: 'from-terracotta to-terracotta/15',
  },
}

const PREF_ICONS = {
  Whiskey: GlassWater,
  Cocktails: Martini,
  Beer,
  'Non-Alcoholic': CupSoda,
  'Just for the Food': Utensils,
}

const FLOATERS = [
  { Icon: Martini, className: 'left-[5%] top-[12%] h-7 w-7 text-gold/15', duration: '13s', delay: '0s' },
  { Icon: Sparkles, className: 'right-[8%] top-[9%] h-6 w-6 text-gold/15', duration: '10s', delay: '-3s' },
  { Icon: Wine, className: 'left-[12%] bottom-[14%] h-6 w-6 text-gold/15', duration: '15s', delay: '-6s' },
  { Icon: Disc3, className: 'right-[14%] bottom-[18%] h-8 w-8 text-gold/15', duration: '17s', delay: '-2s' },
  { Icon: Star, className: 'left-[46%] top-[5%] h-4 w-4 text-gold/15', duration: '9s', delay: '-4s' },
  { Icon: PartyPopper, className: 'right-[40%] bottom-[6%] h-5 w-5 text-gold/15', duration: '12s', delay: '-8s' },
]

function initials(name) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
}

/** Hosts get a crown badge in the floating field (match first name). */
const HOST_FIRST_NAMES = new Set(['shankar', 'sristhi', 'srishti'])

function isHostGuest(guest) {
  const first = normalizePersonName(String(guest?.name || '').trim().split(/\s+/)[0] || '')
  return HOST_FIRST_NAMES.has(first)
}

/** Deterministic random generator so each guest keeps the same spot and path between renders. */
function seededRandom(seed) {
  let h = 2166136261
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
}

const columnsFor = (width) => (width < 600 ? 2 : 3)
/** Pills with preference icons are ~250px wide; only show icons when cells can fit them. */
const MIN_CELL_FOR_PREFS = 300

/**
 * Scatters guests over a jittered grid: one guest per cell keeps them from colliding,
 * while row offsets and per-guest jitter make the layout look random.
 */
function scatter(guests, cols) {
  const compact = cols === 2
  const rowHeight = compact ? 88 : 112
  const rows = Math.ceil(guests.length / cols)
  const edge = compact ? 26 : 12

  const items = guests.map((guest, i) => {
    const rand = seededRandom(String(guest.id))
    const row = Math.floor(i / cols)
    const inRow = Math.min(cols, guests.length - row * cols)
    const col = (i % cols) + (cols - inRow) / 2
    const rowShift = compact ? 0 : row % 2 ? 4 : -4
    const jitterX = (rand() - 0.5) * (compact ? 4 : 6)
    const x = Math.min(100 - edge, Math.max(edge, ((col + 0.5) / cols) * 100 + rowShift + jitterX))
    const y = 36 + row * rowHeight + (rand() - 0.5) * rowHeight * 0.35

    return {
      guest,
      style: {
        left: `${x}%`,
        top: `${y}px`,
        '--wander': `wander-${1 + Math.floor(rand() * 3)}`,
        '--wander-duration': `${14 + rand() * 10}s`,
        '--wander-delay': `${-rand() * 24}s`,
        '--wander-amp': compact ? 0.45 : 0.85,
      },
    }
  })

  return { items, height: rows * rowHeight + 48 }
}

function Avatar({ guest, large = false }) {
  const status = STATUS[guest.status] ?? STATUS.maybe
  const host = isHostGuest(guest)
  return (
    <span className="relative shrink-0">
      <span className={`block rounded-full bg-linear-to-br p-px ${host ? 'from-gold to-gold/40' : status.ring}`}>
        <span
          className={`flex items-center justify-center rounded-full bg-night-3 font-display font-semibold ${
            host ? 'text-gold' : status.avatar
          } ${large ? 'h-16 w-16 text-2xl' : 'h-10 w-10 text-base'}`}
        >
          {initials(guest.name)}
        </span>
      </span>
      {host && (
        <span
          className={`absolute -right-0.5 -top-0.5 flex items-center justify-center rounded-full bg-gold text-night shadow-md shadow-black/40 ring-2 ring-night-2 ${
            large ? 'h-6 w-6' : 'h-4 w-4'
          }`}
          title="Host"
          aria-hidden="true"
        >
          <Crown className={large ? 'h-3.5 w-3.5' : 'h-2.5 w-2.5'} strokeWidth={2.25} />
        </span>
      )}
    </span>
  )
}

function GuestPill({ guest, active, showPrefs, onHover, onLeave, onSelect }) {
  const status = STATUS[guest.status] ?? STATUS.maybe
  const extras = headcountFor(guest) - 1
  const host = isHostGuest(guest)
  const prefs = showPrefs ? (guest.preferences || []).filter((p) => PREF_ICONS[p]).slice(0, 2) : []

  return (
    <button
      type="button"
      data-active={active}
      aria-label={`${guest.name}, ${host ? 'Host, ' : ''}${status.label}. Show details`}
      onMouseEnter={() => onHover(guest.id)}
      onMouseLeave={onLeave}
      onFocus={() => onHover(guest.id)}
      onBlur={onLeave}
      onClick={() => onSelect(guest.id)}
      className={`flex items-center gap-2.5 rounded-full border bg-night-2 py-1.5 pl-1.5 pr-3.5 shadow-lg shadow-black/20 transition-[scale,border-color,background-color,box-shadow] duration-300 hover:scale-105 hover:border-gold/40 hover:bg-night-3 data-[active=true]:scale-105 data-[active=true]:border-gold/60 data-[active=true]:bg-night-3 data-[active=true]:shadow-[0_0_44px_-6px_rgb(214_174_98/0.45)] sm:gap-3 sm:py-2 sm:pl-2 sm:pr-4 ${
        host ? 'border-gold/35' : 'border-cream/10'
      }`}
    >
      <Avatar guest={guest} />
      <span className="flex flex-col items-start leading-tight">
        <span className="flex max-w-[7.5rem] items-center gap-1 sm:max-w-[10rem]">
          <span className="truncate whitespace-nowrap text-sm font-semibold text-cream">{guest.name}</span>
          {host && (
            <span className="shrink-0 rounded-full border border-gold/30 bg-gold/15 px-1.5 py-px text-[9px] font-bold uppercase tracking-wider text-gold">
              Host
            </span>
          )}
        </span>
        <span className="mt-1 flex items-center gap-1.5 whitespace-nowrap text-[11px] text-mist">
          <span className={`h-1.5 w-1.5 rounded-full ${host ? 'bg-gold' : status.dot}`} />
          {host ? 'Host' : status.label}
          {extras > 0 && <span className="text-mist/70">· +{extras}</span>}
        </span>
      </span>
      {prefs.length > 0 && (
        <span className="ml-1 flex -space-x-1.5" aria-hidden="true">
          {prefs.map((p) => {
            const Icon = PREF_ICONS[p]
            return (
              <span
                key={p}
                className="flex h-7 w-7 items-center justify-center rounded-full border border-cream/10 bg-night text-gold/80"
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
              </span>
            )
          })}
        </span>
      )}
    </button>
  )
}

function FloatingField({ guests, paused, activeId, handlers }) {
  const [el, setEl] = useState(null)
  const [width, setWidth] = useState(() =>
    typeof window === 'undefined' ? 1088 : Math.min(window.innerWidth - 40, 1088),
  )

  useEffect(() => {
    if (!el) return undefined
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(el)
    return () => observer.disconnect()
  }, [el])

  const cols = columnsFor(width)
  const showPrefs = width / cols >= MIN_CELL_FOR_PREFS
  const { items, height } = useMemo(() => scatter(guests, cols), [guests, cols])

  return (
    <ul
      ref={setEl}
      className="float-field relative"
      data-paused={paused}
      data-focus={Boolean(activeId)}
      style={{ height }}
    >
      {items.map(({ guest, style }, i) => (
        <li
          key={guest.id}
          className="floater absolute -translate-x-1/2 hover:z-20 focus-within:z-20 data-[active=true]:z-20"
          data-active={activeId === guest.id}
          style={{ ...style, '--pop-delay': `${200 + i * 60}ms` }}
        >
          <span className="pop-in block">
            <GuestPill
              guest={guest}
              active={activeId === guest.id}
              showPrefs={showPrefs}
              {...handlers}
            />
          </span>
        </li>
      ))}
    </ul>
  )
}

/** Soft spotlight and slow rings behind the floating guests, like a dance floor seen from above. */
function StageBackdrop() {
  const ring = 'absolute left-1/2 top-1/2 aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full'
  return (
    <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
      <div className="absolute inset-0 bg-[radial-gradient(50%_60%_at_50%_50%,rgb(214_174_98/0.08),transparent_70%)]" />
      <div className={`${ring} w-[min(60%,400px)] border border-cream/[0.05]`} />
      <div
        className={`${ring} orbit-spin w-[min(92%,640px)] border border-dashed border-gold/[0.14]`}
        style={{ '--orbit-duration': '200s' }}
      />
      <div className={`${ring} w-[min(130%,920px)] border border-cream/[0.04]`} />
    </div>
  )
}

function Spotlight({ guest, pinned, onClear }) {
  if (!guest) {
    return (
      <div className="detail-in flex flex-col items-center text-center">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gold/10 text-gold ring-1 ring-gold/20">
          <Sparkles className="h-4 w-4" strokeWidth={1.75} />
        </span>
        <p className="mt-4 font-display text-2xl italic text-cream">Hover over a guest</p>
        <p className="mt-1.5 max-w-sm text-sm text-mist">
          They&apos;ll stop floating so you can see what they&apos;re in the mood for. On mobile,
          tap a name.
        </p>
      </div>
    )
  }

  const status = STATUS[guest.status] ?? STATUS.maybe
  const extras = headcountFor(guest) - 1
  const host = isHostGuest(guest)
  const prefs = guest.preferences || []

  return (
    <div key={guest.id} className="detail-in flex w-full items-start gap-5">
      <Avatar guest={guest} large />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 font-display text-3xl font-medium leading-tight text-cream">
              <span className="truncate">{guest.name}</span>
              {host && (
                <span className="inline-flex items-center gap-1 rounded-full border border-gold/35 bg-gold/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.18em] text-gold">
                  <Crown className="h-3 w-3" strokeWidth={2.25} />
                  Host
                </span>
              )}
            </p>
            <Flourish onMount delay={150} className="mt-1 w-24" />
            <p className="mt-1 flex items-center gap-2 text-sm text-mist">
              <span className={`h-1.5 w-1.5 rounded-full ${host ? 'bg-gold' : status.dot}`} />
              {host ? 'Host' : status.label}
              {extras > 0 && (
                <span>
                  · bringing {guest.guest_name || `${extras} guest${extras > 1 ? 's' : ''}`}
                </span>
              )}
            </p>
          </div>
          {pinned && (
            <button
              type="button"
              onClick={onClear}
              className="rounded-full p-1.5 text-mist transition-colors hover:text-cream"
              aria-label="Close details"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <p className="label mt-5 text-gold">In the mood for</p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {prefs.length > 0 ? (
            prefs.map((p, i) => {
              const Icon = PREF_ICONS[p] ?? Sparkles
              return (
                <span
                  key={p}
                  className="detail-in inline-flex items-center gap-1.5 rounded-full border border-cream/10 bg-cream/[0.04] px-3 py-1.5 text-xs text-cream/90"
                  style={{ animationDelay: `${120 + i * 70}ms` }}
                >
                  <Icon className="h-3.5 w-3.5 text-gold" strokeWidth={1.75} />
                  {p}
                </span>
              )
            })
          ) : (
            <span className="text-sm text-mist">Nothing shared yet</span>
          )}
        </div>

        {guest.message && (
          <blockquote
            className="detail-in relative mt-5 pl-7 font-display text-lg italic leading-snug text-cream/85"
            style={{ animationDelay: '260ms' }}
          >
            <span
              className="absolute -top-1.5 left-0 font-display text-5xl not-italic leading-none text-gold/45"
              aria-hidden="true"
            >
              &ldquo;
            </span>
            {guest.message}
          </blockquote>
        )}
      </div>
    </div>
  )
}

export default function GuestWall({ rsvps, loading, error, isDemo }) {
  const [filter, setFilter] = useState('all')
  const [hoveredId, setHoveredId] = useState(null)
  const [pinnedId, setPinnedId] = useState(null)
  const [paused, setPaused] = useState(false)

  const attending = useMemo(() => rsvps.filter((r) => r.status !== 'no'), [rsvps])
  const counts = {
    all: attending.length,
    yes: attending.filter((r) => r.status === 'yes').length,
    maybe: attending.filter((r) => r.status === 'maybe').length,
  }
  const visible = useMemo(
    () => (filter === 'all' ? attending : attending.filter((r) => r.status === filter)),
    [attending, filter],
  )

  const activeId = hoveredId ?? pinnedId
  const activeGuest = visible.find((g) => g.id === activeId) ?? null

  const handlers = {
    onHover: setHoveredId,
    onLeave: () => setHoveredId(null),
    onSelect: (id) => {
      setPinnedId((prev) => (prev === id ? null : id))
      setHoveredId(null)
    },
  }

  const selectFilter = (id) => {
    setFilter(id)
    setHoveredId(null)
    setPinnedId(null)
  }

  return (
    <section id="guests" className="relative isolate scroll-mt-16 overflow-hidden py-16 sm:py-24 lg:py-32">
      <Ambient items={FLOATERS} motion="drift" />
      <SectionThread />

      <div className="page-container">
        <div className="flex flex-col gap-6 sm:gap-8 md:flex-row md:items-end md:justify-between">
          <Reveal>
            <SectionHeading kicker="Guest list" title="Who's coming">
              The guest list is filling up. Catch anyone floating by to see what they&apos;re in
              the mood for.
            </SectionHeading>
          </Reveal>

          <Reveal delay={80} className="flex items-center gap-2">
            <div
              role="tablist"
              aria-label="Filter guests"
              className="inline-flex rounded-full border border-cream/10 bg-night-2 p-1"
            >
              {FILTERS.map((f) => {
                const active = filter === f.id
                return (
                  <button
                    key={f.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => selectFilter(f.id)}
                    className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors duration-200 ${
                      active ? 'bg-cream text-night' : 'text-mist hover:text-cream'
                    }`}
                  >
                    {f.label}
                    <span className={`ml-1.5 tabular-nums ${active ? 'text-night/60' : 'text-mist/60'}`}>
                      {counts[f.id]}
                    </span>
                  </button>
                )
              })}
            </div>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-cream/10 bg-night-2 text-mist transition-colors duration-200 hover:text-cream"
              aria-label={paused ? 'Play guest animation' : 'Pause guest animation'}
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            </button>
          </Reveal>
        </div>

        {isDemo && (
          <p className="mt-8 inline-flex items-center gap-2 rounded-full border border-cream/10 px-3.5 py-1.5 text-xs text-mist">
            <span className="h-1.5 w-1.5 rounded-full bg-gold/70" />
            Preview — showing sample guests until the database is connected
          </p>
        )}

        {error && (
          <p role="alert" className="mt-8 rounded-xl border border-red-400/20 bg-red-400/[0.06] px-4 py-3 text-sm text-red-200">
            Couldn&apos;t load the guest list: {error}
          </p>
        )}
      </div>

      {loading ? (
        <div className="page-container mt-12 space-y-4">
          {[0, 1].map((row) => (
            <div key={row} className="flex gap-3 overflow-hidden">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="h-14 w-56 shrink-0 animate-pulse rounded-full border border-cream/10 bg-night-2" />
              ))}
            </div>
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="page-container mt-12">
          <div className="rounded-3xl border border-dashed border-cream/15 px-6 py-16 text-center">
            <p className="font-display text-3xl italic text-cream">The floor is still empty</p>
            <p className="mx-auto mt-3 max-w-xs text-sm text-mist">
              Be the first to RSVP — your name will appear here.
            </p>
            <a href="#rsvp" className="btn btn-ghost mt-6">
              RSVP now
            </a>
          </div>
        </div>
      ) : (
        <>
          <Reveal className="page-container relative mt-6 sm:mt-10">
            <StageBackdrop />
            <FloatingField
              key={filter}
              guests={visible}
              paused={paused}
              activeId={activeId}
              handlers={handlers}
            />
          </Reveal>

          <div className="page-container mt-6 sm:mt-10">
            <div
              className="relative mx-auto flex min-h-[220px] max-w-2xl items-center justify-center rounded-3xl border border-cream/10 bg-night-2/80 p-5 shadow-[0_40px_100px_-50px_rgba(0,0,0,0.9)] sm:min-h-[200px] sm:p-9"
              aria-live="polite"
            >
              <span
                className="absolute inset-x-12 top-0 h-px bg-linear-to-r from-transparent via-gold/60 to-transparent"
                aria-hidden="true"
              />
              <CornerAccents onMount />
              <Spotlight
                guest={activeGuest}
                pinned={Boolean(pinnedId) && activeId === pinnedId}
                onClear={() => setPinnedId(null)}
              />
            </div>
          </div>
        </>
      )}
    </section>
  )
}

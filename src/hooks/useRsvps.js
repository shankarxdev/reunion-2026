import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { headcountFor, LOCAL_RSVP_KEY } from '../lib/event'

const DEMO_STORAGE_KEY = 'kolkata-reunion-demo-rsvps'

/** Dummy guests for local preview when Supabase keys are not set */
const DUMMY_RSVPS = [
  {
    id: 'demo-1',
    name: 'Aryan',
    status: 'yes',
    guests_count: 1,
    guest_name: 'Neha',
    email: 'aryan@example.com',
    preferences: ['Whiskey', 'Just for the Food'],
    message: 'Play some classic Bengali night anthems!',
    created_at: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: 'demo-2',
    name: 'Priya',
    status: 'maybe',
    guests_count: 0,
    guest_name: null,
    email: 'priya@example.com',
    preferences: ['Cocktails'],
    message: 'Trying to clear my calendar—save me a spot!',
    created_at: new Date(Date.now() - 43200000).toISOString(),
  },
  {
    id: 'demo-3',
    name: 'Rahul',
    status: 'yes',
    guests_count: 0,
    guest_name: null,
    email: 'rahul@example.com',
    preferences: ['Beer', 'Cocktails'],
    message: 'Welcome back Shankar!',
    created_at: new Date(Date.now() - 7200000).toISOString(),
  },
  {
    id: 'demo-4',
    name: 'Ananya',
    status: 'yes',
    guests_count: 1,
    guest_name: 'Kabir',
    email: 'ananya@example.com',
    preferences: ['Non-Alcoholic'],
    message: null,
    created_at: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: 'demo-5',
    name: 'Vikram',
    status: 'maybe',
    guests_count: 0,
    guest_name: null,
    email: 'vikram@example.com',
    preferences: ['Beer'],
    message: 'Might make it after work.',
    created_at: new Date(Date.now() - 1800000).toISOString(),
  },
  {
    id: 'demo-6',
    name: 'Sneha',
    status: 'yes',
    guests_count: 0,
    guest_name: null,
    email: 'sneha@example.com',
    preferences: ['Cocktails', 'Just for the Food'],
    message: null,
    created_at: new Date(Date.now() - 900000).toISOString(),
  },
  {
    id: 'demo-7',
    name: 'Ishaan Roy',
    status: 'yes',
    guests_count: 1,
    guest_name: 'Aditi',
    email: 'ishaan@example.com',
    preferences: ['Whiskey'],
    message: 'Wouldn’t miss it for anything.',
    created_at: new Date(Date.now() - 600000).toISOString(),
  },
  {
    id: 'demo-8',
    name: 'Meera Sen',
    status: 'maybe',
    guests_count: 0,
    guest_name: null,
    email: 'meera@example.com',
    preferences: ['Non-Alcoholic', 'Just for the Food'],
    message: null,
    created_at: new Date(Date.now() - 300000).toISOString(),
  },
]

function loadDummy() {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    /* ignore */
  }
  return DUMMY_RSVPS
}

function saveDummy(list) {
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(list))
}

const isDemo = !isSupabaseConfigured

export function useRsvps() {
  const [rsvps, setRsvps] = useState(() => (isDemo ? loadDummy() : []))
  const [loading, setLoading] = useState(!isDemo)
  const [error, setError] = useState(null)
  const [myId, setMyId] = useState(() => localStorage.getItem(LOCAL_RSVP_KEY))

  const fetchRsvps = useCallback(
    () =>
      supabase
        .from('rsvps')
        .select('*')
        .order('created_at', { ascending: false })
        .then(({ data, error: err }) => {
          setError(err ? err.message : null)
          setRsvps(err ? [] : data || [])
          setLoading(false)
        }),
    [],
  )

  useEffect(() => {
    if (isDemo) return undefined
    fetchRsvps()

    const channel = supabase
      .channel('rsvps-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rsvps' }, fetchRsvps)
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [fetchRsvps])

  const myRsvp = useMemo(() => rsvps.find((r) => r.id === myId) || null, [rsvps, myId])

  const rememberId = (id) => {
    localStorage.setItem(LOCAL_RSVP_KEY, id)
    setMyId(id)
  }

  const submitRsvp = useCallback(
    async (payload) => {
      // A saved id can point at a row that no longer exists (e.g. the table was reset).
      const existingId = myRsvp?.id

      if (isDemo) {
        const list = loadDummy()
        const emailKey = String(payload.email || '').trim().toLowerCase()
        const taken = list.find(
          (r) => r.id !== existingId && String(r.email || '').trim().toLowerCase() === emailKey,
        )
        if (taken) {
          throw new Error(
            'This email already has an RSVP. Open the invite on the same device to edit it, or use a different email.',
          )
        }
        const saved = existingId
          ? { ...list.find((r) => r.id === existingId), ...payload }
          : { ...payload, id: `demo-${Date.now()}`, created_at: new Date().toISOString() }
        const next = existingId
          ? list.map((r) => (r.id === existingId ? saved : r))
          : [saved, ...list]
        if (!existingId) rememberId(saved.id)
        saveDummy(next)
        setRsvps(next)
        return saved
      }

      const query = existingId
        ? supabase.from('rsvps').update(payload).eq('id', existingId)
        : supabase.from('rsvps').insert(payload)
      const { data, error: err } = await query.select().single()
      if (err) {
        if (err.code === '23505' || /rsvps_email_unique|duplicate key/i.test(err.message || '')) {
          throw new Error(
            'This email already has an RSVP. Open the invite on the same device to edit it, or use a different email.',
          )
        }
        throw err
      }
      if (!existingId) rememberId(data.id)
      await fetchRsvps()
      return data
    },
    [myRsvp, fetchRsvps],
  )

  const deleteRsvp = useCallback(
    async (id) => {
      if (!id) return
      if (isDemo) {
        const next = loadDummy().filter((r) => r.id !== id)
        saveDummy(next)
        setRsvps(next)
        if (myId === id) {
          localStorage.removeItem(LOCAL_RSVP_KEY)
          setMyId(null)
        }
        return
      }

      const { error: err } = await supabase.from('rsvps').delete().eq('id', id)
      if (err) throw err
      if (myId === id) {
        localStorage.removeItem(LOCAL_RSVP_KEY)
        setMyId(null)
      }
      await fetchRsvps()
    },
    [fetchRsvps, myId],
  )

  const stats = useMemo(() => {
    const attending = rsvps.filter((r) => r.status !== 'no')
    return {
      going: attending.filter((r) => r.status === 'yes').length,
      maybe: attending.filter((r) => r.status === 'maybe').length,
      totalHeadcount: attending.reduce((sum, r) => sum + headcountFor(r), 0),
    }
  }, [rsvps])

  return { rsvps, loading, error, stats, myRsvp, submitRsvp, deleteRsvp, isDemo }
}

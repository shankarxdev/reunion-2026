import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { DEFAULT_EVENT, eventToRow, rowToEvent } from '../lib/event'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

const EventContext = createContext({
  event: DEFAULT_EVENT,
  loading: false,
  fromDb: false,
  error: null,
  refresh: async () => {},
  saveEvent: async () => {},
})

export function EventProvider({ children }) {
  const [event, setEvent] = useState(DEFAULT_EVENT)
  const [fromDb, setFromDb] = useState(false)
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [error, setError] = useState(null)

  const refresh = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setEvent(DEFAULT_EVENT)
      setFromDb(false)
      setLoading(false)
      return
    }
    const { data, error: err } = await supabase.from('event_settings').select('*').eq('id', 1).maybeSingle()
    if (err) {
      setError(err.message)
      setEvent(DEFAULT_EVENT)
      setFromDb(false)
    } else if (data) {
      setError(null)
      setEvent(rowToEvent(data))
      setFromDb(true)
    } else {
      setError(null)
      setEvent(DEFAULT_EVENT)
      setFromDb(false)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return undefined
    const channel = supabase
      .channel('event-settings-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'event_settings' }, () => {
        refresh()
      })
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [refresh])

  const saveEvent = useCallback(async (next) => {
    if (!isSupabaseConfigured || !supabase) {
      setEvent(next)
      setFromDb(false)
      return next
    }
    const row = eventToRow(next)
    const { data, error: err } = await supabase
      .from('event_settings')
      .upsert(row, { onConflict: 'id' })
      .select()
      .single()
    if (err) throw err
    const saved = rowToEvent(data)
    setEvent(saved)
    setFromDb(true)
    setError(null)
    return saved
  }, [])

  const value = useMemo(
    () => ({ event, loading, fromDb, error, refresh, saveEvent }),
    [event, loading, fromDb, error, refresh, saveEvent],
  )

  return <EventContext.Provider value={value}>{children}</EventContext.Provider>
}

export function useEvent() {
  return useContext(EventContext)
}

"use client"

import { useEffect, useState, useRef } from 'react'
import useAuthStore from '@/stores/authStore'

export default function useCelebrations(windowDays = 7) {
  const { profile } = useAuthStore()
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const debounceTimeoutRef = useRef(null)
  const lastRequestRef = useRef(null)
  const cacheRef = useRef(new Map())

  useEffect(() => {
    if (!profile?.id) return
    let cancelled = false

    // Debounce the request to prevent rapid calls
    const debouncedLoad = () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current)
      }
      
      debounceTimeoutRef.current = setTimeout(async () => {
        if (cancelled) return
        
        // Check if we have a recent cache entry
        const cacheKey = `${profile.id}-${windowDays}`
        const cached = cacheRef.current.get(cacheKey)
        const now = Date.now()
        
        if (cached && (now - cached.timestamp) < 30000) { // 30 second cache
          setEvents(cached.events)
          setLoading(false)
          return
        }
        
        // Prevent duplicate requests
        if (lastRequestRef.current === cacheKey) {
          return
        }
        lastRequestRef.current = cacheKey

        if (typeof window === 'undefined') return
        if (navigator && 'onLine' in navigator && navigator.onLine === false) {
          setEvents([])
          setLoading(false)
          return
        }
        
        setLoading(true)
        setError(null)
        
        try {
          const res = await fetch('/api/community/celebrations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: profile.id, windowDays }),
            cache: 'no-store'
          })
          
          if (!res.ok) {
            if (!cancelled) {
              setEvents([])
              setError(`Failed to load (${res.status})`)
            }
            return
          }
          
          const data = await res.json().catch(() => ({ success: false }))
          if (cancelled) return
          
          if (data && data.success) {
            const eventData = Array.isArray(data.events) ? data.events : []
            setEvents(eventData)
            
            // Cache the result
            cacheRef.current.set(cacheKey, {
              events: eventData,
              timestamp: now
            })
          } else {
            setEvents([])
            setError(data?.error || 'Failed to load')
          }
        } catch (e) {
          if (!cancelled) {
            setEvents([])
            setError(e?.message || 'Network error')
          }
        } finally {
          if (!cancelled) {
            setLoading(false)
            lastRequestRef.current = null
          }
        }
      }, 1000) // 1 second debounce
    }

    debouncedLoad()
    
    return () => {
      cancelled = true
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current)
      }
      lastRequestRef.current = null
    }
  }, [profile?.id, windowDays])

  return { events, loading, error }
}

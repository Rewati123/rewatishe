'use client'

import { useEffect, useRef } from 'react'

/**
 * Next.js-safe hook for adding event listeners
 * Automatically handles cleanup and SSR safety
 */
export function useEventListener(eventName, handler, element) {
  // Create a ref that stores handler
  const savedHandler = useRef()

  // Update ref.current value if handler changes
  useEffect(() => {
    savedHandler.current = handler
  }, [handler])

  useEffect(() => {
    // Define the listening target
    const targetElement = element || (typeof window !== 'undefined' ? window : null)
    
    if (!targetElement?.addEventListener) return

    // Create event listener that calls handler function stored in ref
    const eventListener = (event) => savedHandler.current(event)

    // Add event listener
    targetElement.addEventListener(eventName, eventListener, { passive: true })

    // Remove event listener on cleanup
    return () => {
      targetElement.removeEventListener(eventName, eventListener)
    }
  }, [eventName, element])
}

/**
 * Hook for document event listeners
 */
export function useDocumentEventListener(eventName, handler) {
  const savedHandler = useRef()

  useEffect(() => {
    savedHandler.current = handler
  }, [handler])

  useEffect(() => {
    if (typeof document === 'undefined') return

    const eventListener = (event) => savedHandler.current(event)
    document.addEventListener(eventName, eventListener, { passive: true })

    return () => {
      document.removeEventListener(eventName, eventListener)
    }
  }, [eventName])
}

/**
 * Hook for window resize events with debouncing
 */
export function useWindowResize(handler, delay = 100) {
  const savedHandler = useRef()
  const timeoutRef = useRef()

  useEffect(() => {
    savedHandler.current = handler
  }, [handler])

  useEffect(() => {
    if (typeof window === 'undefined') return

    const debouncedHandler = () => {
      clearTimeout(timeoutRef.current)
      timeoutRef.current = setTimeout(() => {
        savedHandler.current()
      }, delay)
    }

    window.addEventListener('resize', debouncedHandler, { passive: true })
    
    // Call immediately to set initial state
    savedHandler.current()

    return () => {
      window.removeEventListener('resize', debouncedHandler)
      clearTimeout(timeoutRef.current)
    }
  }, [delay])
}

/**
 * Hook for scroll events with throttling
 */
export function useScrollEvent(handler, throttle = 16) {
  const savedHandler = useRef()
  const isThrottled = useRef(false)

  useEffect(() => {
    savedHandler.current = handler
  }, [handler])

  useEffect(() => {
    if (typeof window === 'undefined') return

    const throttledHandler = () => {
      if (isThrottled.current) return
      
      isThrottled.current = true
      requestAnimationFrame(() => {
        savedHandler.current()
        isThrottled.current = false
      })
    }

    window.addEventListener('scroll', throttledHandler, { passive: true })

    return () => {
      window.removeEventListener('scroll', throttledHandler)
    }
  }, [])
}
